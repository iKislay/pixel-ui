"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Monitor, Play, Redo2, Smartphone, Tablet, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import StudioCanvas, { type BoardActions, type Drag, type Mode, type Place, type Selection } from "@/components/studio/StudioCanvas";
import StudioInspector, { Segmented, type InspectorActions } from "@/components/studio/StudioInspector";
import StudioLibrary from "@/components/studio/StudioLibrary";
import StudioPreview from "@/components/studio/StudioPreview";
import { copyOf, detach, makeComponent, nestsIn, removeComponent, syncComponents } from "@/lib/design/component";
import { emptyDoc, parseDoc, STORE, VERSION } from "@/lib/design/doc";
import { override, reset, type Size } from "@/lib/design/responsive";
import { BACK, type Interaction } from "@/lib/design/interaction";
import {
  build,
  clone,
  createNode,
  dropSpot,
  find,
  insert,
  move,
  remove,
  slotLayout,
  swapKind,
  update,
  uid,
  walk,
  type Node,
  type Spot,
} from "@/lib/design/node";
import { canFlyInto, definition, slotOf, triggers, type Value } from "@/lib/design/registry";

// where pages saved before the node model live; read once and migrated
const OLD_STORE = "pixel-ui:studio:v2";

// quick adds onto a free canvas take the first open spot so they never land on top of each other
const SLOTS = [0.5, 0.3, 0.7].flatMap((y) => [0.5, 0.25, 0.75].map((x) => ({ x, y })));

function load(): Node {
  try {
    const saved = localStorage.getItem(STORE) ?? localStorage.getItem(OLD_STORE);
    return parseDoc(saved ? JSON.parse(saved) : null).root;
  } catch {
    return emptyDoc().root;
  }
}

const editable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

const pagesOf = (root: Node) => root.slots.pages ?? [];
const pageOf = (root: Node, id?: string) => pagesOf(root).find((p) => !!id && !!find(p, id));
const isBlank = (root: Node) =>
  pagesOf(root).length === 1 && ["blocks", "background", "items"].every((slot) => !pagesOf(root)[0].slots[slot]?.length);

const newPage = (root: Node) => {
  const n = pagesOf(root).length + 1;
  return createNode("page", { props: { name: `Page ${n}`, path: `/page-${n}` } });
};

const linkTo = (to: string, trigger: string, transition: Interaction["transition"], delay = 0): Interaction => ({
  id: uid(),
  trigger,
  to,
  transition,
  duration: transition === "fly-through" ? 1000 : 600,
  easing: "ease-in-out",
  delay,
});

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

// going free keeps everything where it was on screen, read from the board before the switch
function placeFromBoard(node: Node, slot: string): Node {
  const el = document.querySelector<HTMLElement>(`[data-node="${node.id}"]`);
  if (!el) return node;
  const box = el.getBoundingClientRect();
  const z = box.width / el.offsetWidth || 1;
  // a free section is three quarters of a screen tall, the screen being the frame's --screen
  const height = 0.75 * (parseFloat(getComputedStyle(el).getPropertyValue("--screen")) || 900);
  const kids = node.slots[slot].map((kid) => {
    if (kid.place) return kid;
    const r = document.querySelector(`[data-node="${kid.id}"]`)?.getBoundingClientRect();
    if (!r) return { ...kid, place: { x: 0.5, y: 0.5 } };
    const x = (r.left + r.width / 2 - box.left) / z / el.offsetWidth;
    const y = (r.top + r.height / 2 - box.top) / z / height;
    return { ...kid, place: { x: clamp01(x), y: clamp01(y) } };
  });
  return { ...node, slots: { ...node.slots, [slot]: kids } };
}

// going back to flowing keeps the reading order of where things were placed
const byPlace = (a: Node, b: Node) => (a.place?.y ?? 0) - (b.place?.y ?? 0) || (a.place?.x ?? 0) - (b.place?.x ?? 0);

// edits are grouped when they land within this window, so one drag is one undo
const BATCH = 500;

export default function Studio() {
  const [root, setRaw] = useState<Node>(load);
  // every edit lets a changed component copy update the rest
  const setRoot = (next: Node) => setRaw(syncComponents(root, next));
  const [selection, setSelection] = useState<Selection>(null);
  const [mode, setMode] = useState<Mode>("design");
  // the screen being designed; moves and hides on a smaller one only change that one
  const [size, setSize] = useState<Size>("desktop");
  const [drag, setDrag] = useState<Drag>(null);
  const [previewing, setPreviewing] = useState(false);
  const [clearing, setClearing] = useState(false);
  const history = useRef({ past: [] as Node[], future: [] as Node[], last: root, at: 0, skip: false });

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify({ version: VERSION, root }));
    } catch {
      // storage can be blocked; the studio still works for this visit
    }
    const h = history.current;
    if (h.last === root) return;
    if (h.skip) h.skip = false;
    else {
      const now = Date.now();
      if (now - h.at > BATCH) h.past = [...h.past.slice(-99), h.last];
      h.at = now;
      h.future = [];
    }
    h.last = root;
  }, [root]);

  const undo = () => {
    const h = history.current;
    const prev = h.past.pop();
    if (!prev) return;
    h.future.push(root);
    h.skip = true;
    setRaw(prev);
  };

  const redo = () => {
    const h = history.current;
    const next = h.future.pop();
    if (!next) return;
    h.past.push(root);
    h.skip = true;
    setRaw(next);
  };

  useEffect(() => {
    if (!clearing) return;
    const timer = setTimeout(() => setClearing(false), 3000);
    return () => clearTimeout(timer);
  }, [clearing]);

  const select = (id: string | null, link?: string) => setSelection(id ? { id, link } : null);
  const edit = (id: string, fn: (n: Node) => Node) => setRoot(update(root, id, fn));

  const put = (kind: string, spot: Spot, place?: Place, component?: string) => {
    if (component && nestsIn(root, spot.parent, component)) return;
    const node = (component && copyOf(root, component)) || build(kind);
    if (place) node.place = place;
    const next = insert(root, spot.parent, spot.slot, spot.index, node);
    if (!next) return;
    setRoot(next);
    select(node.id);
  };

  const setBackground = (ownerId: string, kind: string | null) =>
    edit(ownerId, (n) => ({ ...n, slots: { ...n.slots, background: kind ? [build(kind)] : [] } }));

  const addLink = (sourceId: string, to: string | null) => {
    let next = root;
    let dest = to;
    if (!dest) {
      const page = newPage(root);
      next = insert(root, root.id, "pages", pagesOf(root).length, page) ?? root;
      dest = page.id;
    }
    const source = find(next, sourceId)?.node;
    const def = source && definition(source.kind);
    if (!source || !def) return;
    const options = triggers(def);
    const trigger = options.find((t) => !source.links.some((l) => l.trigger === t)) ?? options[0];
    if (!trigger) return;
    const opener = pagesOf(next).find((p) => p.id === dest)?.slots.blocks?.[0]?.kind ?? "";
    const link = canFlyInto(source.kind, opener)
      ? linkTo(dest, trigger, "fly-through")
      : { ...linkTo(dest, trigger, "dissolve", trigger === "after-delay" ? 2000 : 0), duration: 400, easing: "ease-out" as const };
    setRoot(update(next, sourceId, (n) => ({ ...n, links: [...n.links, link] })));
    select(sourceId, link.id);
  };

  const actions: BoardActions & InspectorActions = {
    select,
    insert: put,
    move: (id, spot, place) => {
      const next = move(root, id, spot.parent, spot.slot, spot.index);
      if (next) setRoot(place ? update(next, id, (n) => ({ ...n, place })) : next);
    },
    place: (id, place) => edit(id, (n) => (size === "desktop" ? { ...n, place } : override(n, size, { place }))),
    resetSize: (id) => size !== "desktop" && edit(id, (n) => reset(n, size)),
    shift: (id, by) => {
      const at = find(root, id);
      if (!at?.parent || !at.slot) return;
      const next = move(root, id, at.parent.id, at.slot, at.index + (by > 0 ? 2 : -1));
      if (next) setRoot(next);
    },
    duplicate: (id) => {
      const at = find(root, id);
      if (!at?.parent || !at.slot) return;
      const copy = clone(at.node);
      if (copy.place) copy.place = { x: Math.min(1, copy.place.x + 0.04), y: Math.min(1, copy.place.y + 0.06) };
      if (definition(copy.kind)?.level === "page") copy.props = { ...copy.props, name: `${String(copy.props.name ?? "Page")} copy` };
      const next = insert(root, at.parent.id, at.slot, at.index + 1, copy);
      if (!next) return;
      setRoot(next);
      select(copy.id);
    },
    remove: (id) => {
      const at = find(root, id);
      if (!at?.parent) return;
      if (definition(at.node.kind)?.level === "page" && pagesOf(root).length < 2) return;
      setRoot(remove(root, id));
      setSelection((sel) => (sel && find(at.node, sel.id) ? (at.parent!.id === root.id ? null : { id: at.parent!.id }) : sel));
    },
    setBackground,
    makeComponent: (id) => {
      const next = makeComponent(root, id);
      if (next) setRaw(next);
    },
    detach: (id) => setRaw(detach(root, id)),
    setProp: (id, name, value) => {
      if (name === "hidden" && size !== "desktop") return edit(id, (n) => override(n, size, { hidden: value === true }));
      const before = find(root, id)?.node;
      if (!before) return;
      let after: Node = { ...before, props: { ...before.props, [name]: value } };
      for (const slot of definition(before.kind)?.slots ?? []) {
        const was = slotLayout(before, slot.name);
        const now = slotLayout(after, slot.name);
        if (was === now) continue;
        after =
          now === "free"
            ? placeFromBoard(after, slot.name)
            : { ...after, slots: { ...after.slots, [slot.name]: [...after.slots[slot.name]].sort(byPlace) } };
      }
      setRoot(update(root, id, () => after));
    },
    setSound: (id, event, sound) =>
      edit(id, (n) => {
        const sounds = { ...n.sounds };
        if (sound) sounds[event] = sound;
        else delete sounds[event];
        return { ...n, sounds };
      }),
    swap: (id, kind) => edit(id, (n) => swapKind(n, kind)),
    addChild: (parentId, slot, kind) => put(kind, { parent: parentId, slot, index: find(root, parentId)?.node.slots[slot]?.length ?? 0 }),
    addLink,
    addInteraction: (id) => {
      const own = pageOf(root, id);
      const pages = pagesOf(root);
      const next = pages[pages.indexOf(own!) + 1] ?? pages.find((p) => p !== own);
      addLink(id, next?.id ?? null);
    },
    setLink: (id, linkId, patch) => edit(id, (n) => ({ ...n, links: n.links.map((l) => (l.id === linkId ? { ...l, ...patch } : l)) })),
    removeLink: (id, linkId) => {
      edit(id, (n) => ({ ...n, links: n.links.filter((l) => l.id !== linkId) }));
      select(id);
    },
    addPage: (withKind) => {
      const page = newPage(root);
      const level = withKind ? definition(withKind)?.level : undefined;
      if (withKind && level === "block") page.slots.blocks = [build(withKind)];
      if (withKind && level === "background") page.slots.background = [build(withKind)];
      if (withKind && level === "primitive") page.slots.items = [{ ...build(withKind), place: { x: 0.5, y: 0.5 } }];
      const next = insert(root, root.id, "pages", pagesOf(root).length, page);
      if (!next) return;
      setRoot(next);
      select(page.id);
    },
  };

  // a click in the library lands somewhere sensible: by the selection if it fits there, else on the current page
  const add = (kind: string, component?: string) => {
    const def = definition(kind);
    if (!def) return;
    const page = pageOf(root, selection?.id) ?? pagesOf(root)[0];
    if (def.level === "background") {
      const path = selection ? find(root, selection.id) : undefined;
      const owner = path ? [path.node, ...[...path.path].reverse()].find((n) => slotOf(n.kind, "background")) : page;
      return setBackground((owner ?? page).id, kind);
    }
    // blocks stack on the page and anything else lands on the page itself, never wrapped in a block of its own
    const near = selection && dropSpot(root, selection.id, kind);
    const spot = near && !(component && nestsIn(root, near.parent, component)) ? near : dropSpot(root, page.id, kind);
    if (!spot) return;
    const parent = find(root, spot.parent)!.node;
    const free = slotLayout(parent, spot.slot) === "free";
    const taken = parent.slots[spot.slot] ?? [];
    const place = free ? (SLOTS.find((p) => taken.every((t) => !t.place || Math.hypot(t.place.x - p.x, t.place.y - p.y) > 0.15)) ?? SLOTS[0]) : undefined;
    put(kind, spot, place, component);
  };

  const applyTextStyle = (style: string) => {
    const node = selection && find(root, selection.id)?.node;
    const prop = node && definition(node.kind)?.props.find((p) => p.kind === "text-style");
    if (node && prop) actions.setProp(node.id, prop.name, style);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (previewing || editable(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (e.key === "Escape") setSelection(null);
      else if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && key === "y") {
        e.preventDefault();
        redo();
      } else if (mod && key === "d" && selection) {
        e.preventDefault();
        actions.duplicate(selection.id);
      } else if ((e.key === "Delete" || e.key === "Backspace") && selection) {
        e.preventDefault();
        if (selection.link) actions.removeLink(selection.id, selection.link);
        else actions.remove(selection.id);
      } else if (e.shiftKey && key === "p") setMode((m) => (m === "design" ? "prototype" : "design"));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  let interactions = 0;
  walk(root, (n) => (interactions += n.links.length));
  const pages = pagesOf(root);

  return (
    <>
      <AnimatePresence>
        {previewing && <StudioPreview root={root} start={pageOf(root, selection?.id)?.id} onOpenChange={setPreviewing} />}
      </AnimatePresence>

      {/* the live board unmounts during the preview so its webgl contexts are freed */}
      {!previewing && (
        <div className="flex h-svh gap-2 overflow-hidden bg-background p-2 text-foreground max-lg:h-auto max-lg:min-h-svh max-lg:flex-col max-lg:overflow-visible">
          <aside className="flex w-[272px] shrink-0 flex-col p-4 max-lg:h-[50svh] max-lg:w-full">
            <StudioLibrary
              root={root}
              selection={selection}
              onSelect={(id) => select(id)}
              onAdd={add}
              onAddComponent={(id) => {
                const main = root.slots.components?.find((c) => c.id === id);
                if (main) add(main.kind, id);
              }}
              onRemoveComponent={(id) => setRaw(removeComponent(root, id))}
              onDrag={setDrag}
              onTextStyle={applyTextStyle}
              onMove={(id, spot) => actions.move(id, spot)}
              onRemove={actions.remove}
            />
          </aside>

          <main className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex h-10 shrink-0 items-center gap-3 px-3">
              <div className="flex items-center gap-0.5">
                <Button size="icon" variant="ghost" aria-label="Undo (Ctrl Z)" onClick={undo}>
                  <Undo2 className="size-4" />
                </Button>
                <Button size="icon" variant="ghost" aria-label="Redo (Ctrl Shift Z)" onClick={redo}>
                  <Redo2 className="size-4" />
                </Button>
              </div>
              <div role="group" aria-label="Screen size" className="flex items-center gap-0.5 rounded-full bg-muted/60 p-0.5">
                {(
                  [
                    ["desktop", Monitor],
                    ["tablet", Tablet],
                    ["phone", Smartphone],
                  ] as const
                ).map(([s, Icon]) => (
                  <button
                    key={s}
                    type="button"
                    aria-label={`Design for ${s}`}
                    aria-pressed={size === s}
                    onClick={() => setSize(s)}
                    className="grid size-7 cursor-pointer place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-1 focus-visible:ring-brand/60 aria-pressed:bg-background aria-pressed:text-foreground aria-pressed:shadow-xs"
                  >
                    <Icon className="size-3.5" />
                  </button>
                ))}
              </div>
              <p className="text-[13px] font-medium text-muted-foreground max-xl:hidden">
                {pages.length} {pages.length === 1 ? "page" : "pages"}, {interactions} {interactions === 1 ? "interaction" : "interactions"}
              </p>
              <div className="mx-auto w-56">
                <Segmented label="Mode" options={["design", "prototype"]} value={mode} onChange={(v) => setMode(v as Mode)} />
              </div>
              <div className="flex items-center gap-2">
                {!isBlank(root) && (
                  <Button
                    size="sm"
                    variant={clearing ? "destructive" : "ghost"}
                    onClick={() => {
                      if (!clearing) return setClearing(true);
                      setRoot(emptyDoc().root);
                      setSelection(null);
                      setClearing(false);
                    }}
                  >
                    {clearing ? "Click again to clear" : "Clear"}
                  </Button>
                )}
                <Button size="sm" onClick={() => setPreviewing(true)}>
                  <Play className="size-3.5 fill-current" />
                  Preview
                </Button>
              </div>
            </div>

            <div
              style={{ cornerShape: "squircle" } as React.CSSProperties}
              className="relative min-h-0 flex-1 overflow-hidden rounded-[45px] bg-card max-lg:min-h-[70svh]"
            >
              <StudioCanvas root={root} selection={selection} mode={mode} drag={drag} size={size} actions={actions} />
              {isBlank(root) && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center p-6">
                  <div className="pointer-events-auto flex flex-col items-center gap-3 rounded-[32px] bg-popover/90 px-10 py-9 text-center shadow-xl backdrop-blur">
                    <h1 className="font-serif text-4xl font-normal tracking-tight sm:text-5xl">
                      Build a <span className="italic">site</span>
                    </h1>
                    <p className="max-w-sm text-sm font-medium text-muted-foreground">
                      Pages stack blocks, blocks hold primitives, and every part takes any style we make. Start from one of these, or
                      drag a block onto the page.
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                      <Button size="sm" onClick={() => setRoot(signInFlow())}>
                        Sign in flow
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setRoot(heroIntoCorridor())}>
                        Hero into corridor
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </main>

          <aside className="no-scrollbar w-[300px] shrink-0 overflow-y-auto rounded-2xl bg-background max-lg:w-full">
            <StudioInspector
              key={selection?.id ?? "none"}
              mode={mode}
              size={size}
              root={root}
              selection={selection}
              actions={actions}
            />
          </aside>
        </div>
      )}
    </>
  );
}

// two pages that show the model off: a sign in placed straight on the page, wired to a welcome page and back
function signInFlow(): Node {
  const welcome = createNode("page", { props: { name: "Welcome", path: "/welcome" } });
  const at = (kind: string, x: number, y: number, props: Record<string, Value> = {}) => {
    const node = build(kind, props);
    node.place = { x, y };
    return node;
  };
  const otp = at("otp-input", 0.5, 0.46);
  const passkey = at("passkey-button", 0.5, 0.58);
  otp.links = [linkTo(welcome.id, "success", "push-left", 500)];
  passkey.links = [linkTo(welcome.id, "verified", "zoom-in", 300)];
  const signIn = createNode("page", {
    props: { name: "Sign in", path: "/" },
    slots: { background: [], blocks: [], items: [at("text", 0.5, 0.32, { content: "Sign in", style: "serif", size: "lg" }), otp, passkey] },
  });
  const out = at("button", 0.5, 0.6, { label: "Sign out", variant: "secondary" });
  out.links = [linkTo(BACK, "press", "push-right")];
  welcome.slots = {
    background: [build("ascii-jellyfish")],
    blocks: [],
    items: [at("text", 0.5, 0.42, { content: "Welcome back", style: "display", size: "xl", effect: "glitch" }), out],
  };
  return createNode("template", { props: { name: "Sign in flow" }, slots: { pages: [signIn, welcome] } });
}

function heroIntoCorridor(): Node {
  const work = createNode("page", { props: { name: "Work", path: "/work" }, slots: { background: [], blocks: [build("gallery-corridor")], items: [] } });
  const hero = build("dimension-hero");
  hero.links = [linkTo(work.id, "exit", "fly-through")];
  const home = createNode("page", { props: { name: "Home", path: "/" }, slots: { background: [], blocks: [hero], items: [] } });
  return createNode("template", { props: { name: "Portfolio" }, slots: { pages: [home, work] } });
}
