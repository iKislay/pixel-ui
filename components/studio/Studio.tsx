"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "motion/react";
import { Check, FileArchive, FileText, FolderOpen, KeyRound, Link2, Monitor, Play, Plus, Redo2, Share2, Sparkles, Smartphone, Tablet, Trash2, Undo2, Upload, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { DropdownMenu } from "@/components/ui/dropdown-menu";
import TemplatePreview from "@/components/gallery/TemplatePreview";
import StudioCanvas, { picked, type BoardActions, type Drag, type Mode, type Place, type Selection } from "@/components/studio/StudioCanvas";
import StudioInspector, { Segmented, type InspectorActions } from "@/components/studio/StudioInspector";
import LinkLicense from "@/components/studio/LinkLicense";
import ShareGate, { type Gate } from "@/components/studio/ShareGate";
import type { ProStatus } from "@/lib/pro-status";
import StudioLibrary from "@/components/studio/StudioLibrary";
import StudioPreview from "@/components/studio/StudioPreview";
import { copyOf, detach, makeComponent, nestsIn, removeComponent, syncComponents } from "@/lib/design/component";
import { emptyDoc, parseDoc, STORE, VERSION } from "@/lib/design/doc";
import { exportCode } from "@/lib/design/export";
import { aiPrompt } from "@/lib/design/prompt";
import { group, ungroup } from "@/lib/design/group";
import { override, reset, type Size } from "@/lib/design/responsive";
import { shareLink, sharedSite } from "@/lib/design/share";
import { mergeCloud, parseSites, setAside, shelve, siteName, SITES, type Site } from "@/lib/design/sites";
import { linkTo, TEMPLATES } from "@/lib/design/templates";
import { zip } from "@/lib/zip";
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
  type Node,
  type Spot,
} from "@/lib/design/node";
import { canFlyInto, definition, isPart, slotOf, triggers } from "@/lib/design/registry";

// where pages saved before the node model live; read once and migrated
const OLD_STORE = "pixel-ui:studio:v2";

// quick adds onto a free canvas take the first open spot so they never land on top of each other
const SLOTS = [0.5, 0.3, 0.7].flatMap((y) => [0.5, 0.25, 0.75].map((x) => ({ x, y })));

function load(): Site {
  try {
    const raw = JSON.parse(localStorage.getItem(STORE) ?? localStorage.getItem(OLD_STORE) ?? "null");
    return { root: parseDoc(raw).root, saved: typeof raw?.saved === "number" ? raw.saved : 0 };
  } catch {
    return { root: emptyDoc().root, saved: 0 };
  }
}

// false when storage is blocked or full; the studio still works for this visit
function flush(unsaved: { current: Node | null }) {
  if (!unsaved.current) return true;
  try {
    localStorage.setItem(STORE, JSON.stringify({ version: VERSION, root: unsaved.current, saved: Date.now() }));
    unsaved.current = null;
    return true;
  } catch {
    return false;
  }
}

const editable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

const pagesOf = (root: Node) => root.slots.pages ?? [];
const pageOf = (root: Node, id?: string) => pagesOf(root).find((p) => !!id && !!find(p, id));
const isBlank = (root: Node) =>
  pagesOf(root).length === 1 && ["blocks", "background", "items"].every((slot) => !pagesOf(root)[0].slots[slot]?.length);

// a template asked for in the link opens straight away on a blank board, and waits for a yes over real work
function start() {
  const { root: saved, saved: at } = load();
  const asked = TEMPLATES.find((t) => t.id === new URLSearchParams(window.location.search).get("template"));
  return asked && isBlank(saved) ? { root: asked.make(), saved: 0 } : { root: saved, saved: at, offer: asked };
}

const newPage = (root: Node) => {
  const n = pagesOf(root).length + 1;
  return createNode("page", { props: { name: `Page ${n}`, path: `/page-${n}` } });
};

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

// going free keeps everything where it was on screen, read from the board before the switch
function placeFromBoard(node: Node, slot: string): Node {
  const el = document.querySelector<HTMLElement>(`[data-node="${node.id}"]`);
  if (!el) return node;
  const box = el.getBoundingClientRect();
  const z = box.width / el.offsetWidth || 1;
  // a free group keeps the height it has now; a free section is three quarters of a screen tall
  const height = node.kind === "group" ? el.offsetHeight : 0.75 * (parseFloat(getComputedStyle(el).getPropertyValue("--screen")) || 900);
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

// a group going free is pinned at the size it has on the board, so nothing inside jumps
function groupSize(node: Node): Node {
  const el = document.querySelector<HTMLElement>(`[data-node="${node.id}"]`);
  if (node.kind !== "group" || !el) return node;
  return { ...node, props: { ...node.props, w: Math.max(120, el.offsetWidth), h: Math.max(80, el.offsetHeight) } };
}

// going back to flowing keeps the reading order of where things were placed
const byPlace = (a: Node, b: Node) => (a.place?.y ?? 0) - (b.place?.y ?? 0) || (a.place?.x ?? 0) - (b.place?.x ?? 0);

// edits are grouped when they land within this window, so one drag is one undo
const BATCH = 500;

export default function Studio({ pro: check }: { pro: Promise<ProCheck> }) {
  const [opening] = useState(start);
  const [root, setRaw] = useState<Node>(opening.root);
  const [offer, setOffer] = useState<{ name: string; make: () => Node } | undefined>(opening.offer);
  // the template picker shows over a blank board until it is closed
  const [picking, setPicking] = useState(true);
  // every edit lets a changed component copy update the rest
  const setRoot = (next: Node) => setRaw(syncComponents(root, next));
  const [selection, setSelection] = useState<Selection>(null);
  const [mode, setMode] = useState<Mode>("design");
  // the screen being designed; moves and hides on a smaller one only change that one
  const [size, setSize] = useState<Size>("desktop");
  const [drag, setDrag] = useState<Drag>(null);
  const [previewing, setPreviewing] = useState(false);
  const [copied, setCopied] = useState<"link" | "prompt" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [steps, setSteps] = useState({ back: 0, forward: 0 });
  // copied parts live for this visit only
  const clipboard = useRef<Node | null>(null);
  const history = useRef({ past: [] as Node[], future: [] as Node[], last: root, at: 0, skip: false });

  // saved once edits settle, so a drag is not written to storage every frame; leaving the page or the studio saves at once
  const unsaved = useRef<Node | null>(null);
  const [stored, setStored] = useState(true);
  useEffect(() => {
    unsaved.current = root;
    const timer = setTimeout(() => setStored(flush(unsaved)), 300);
    return () => clearTimeout(timer);
  }, [root]);
  useEffect(() => {
    const leave = () => flush(unsaved);
    window.addEventListener("pagehide", leave);
    return () => {
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, []);

  useEffect(() => {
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
    setSteps({ back: h.past.length, forward: h.future.length });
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

  // a shared site opened for remixing loads like a template: straight onto a blank board, or offered over real work
  useEffect(() => {
    const url = new URL(window.location.href);
    const loading = sharedSite(url);
    url.hash = "";
    url.searchParams.delete("s");
    window.history.replaceState(window.history.state, "", url);
    loading.then((got) => {
      const shared = got?.root;
      if (!shared) return;
      if (isBlank(shared)) return setNotice("That shared site has expired or does not exist");
      if (isBlank(opening.root)) setRaw(shared);
      else setOffer({ name: "the shared site", make: () => shared });
    });
  }, [opening.root]);

  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has("template")) return;
    url.searchParams.delete("template");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(null), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const [sites, setSites] = useState<Site[]>(() => {
    try {
      return parseSites(localStorage.getItem(SITES));
    } catch {
      return [];
    }
  });
  const fileInput = useRef<HTMLInputElement>(null);

  // signed in, every site is also kept in the account; off means this device only
  const [cloud, setCloud] = useState<"off" | "on" | "failed">("off");
  const pushSite = (site: Site) =>
    fetch("/api/sites", { method: "PUT", body: JSON.stringify(site) }).then(
      (res) => setCloud(res.ok ? "on" : "failed"),
      () => setCloud("failed"),
    );

  // the account's sites join the menu; a newer copy of the open one is offered, an older or missing one is sent up
  useEffect(() => {
    fetch("/api/sites")
      .then((res) => (res.ok ? res.json() : null))
      .then((body: { sites?: unknown } | null) => {
        if (!body) return;
        setCloud("on");
        const remote = parseSites(JSON.stringify(body.sites ?? []));
        const open = remote.find((s) => s.root.id === opening.root.id);
        if (open && open.saved > opening.saved) {
          setOffer({ name: `the newer copy of ${siteName(open.root)} from your account`, make: () => open.root });
        } else if (!isBlank(opening.root)) {
          pushSite({ root: opening.root, saved: opening.saved || Date.now() });
        }
        for (const s of sites) {
          const there = remote.find((r) => r.root.id === s.root.id);
          if (!there || there.saved < s.saved) pushSite(s);
        }
        const merged = mergeCloud(sites, remote, opening.root.id);
        setSites(merged);
        try {
          localStorage.setItem(SITES, JSON.stringify(merged));
        } catch {
          // the menu still shows them for this visit
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // sent a few seconds after edits settle; the site as it opened is already handled above
  useEffect(() => {
    if (cloud === "off" || root === opening.root) return;
    const timer = setTimeout(() => pushSite({ root, saved: Date.now() }), 4000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [root, cloud === "off"]);

  // another site starts its own history, so undo never carries one site into the next
  const switchTo = (next: Node, rest: Site[] = sites, keep = true) => {
    const list = !keep || isBlank(root) ? rest : shelve(rest, setAside(root, next));
    if (cloud !== "off" && list !== rest) pushSite(list[0]);
    setSites(list);
    try {
      localStorage.setItem(SITES, JSON.stringify(list));
    } catch {
      setNotice("Not saved: this browser blocks storage");
    }
    const h = history.current;
    h.past = [];
    h.future = [];
    h.skip = true;
    setRaw(next);
    setSelection(null);
    setOffer(undefined);
  };

  // deleting opens the latest other site, or a blank board with the template picker
  const [deleting, setDeleting] = useState(false);
  const deleteSite = () => {
    // the account drops a site sent up with nothing on it
    if (cloud !== "off") pushSite({ root: { ...emptyDoc().root, id: root.id }, saved: 0 });
    const [next, ...rest] = sites;
    switchTo(next?.root ?? emptyDoc().root, rest, false);
    setPicking(!next);
    setDeleting(false);
    setNotice(`Deleted ${siteName(root)}`);
  };

  const save = (blob: Blob, name: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const openFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 5_000_000) return setNotice("That file is too big to be a site");
    let next: Node;
    try {
      next = parseDoc(JSON.parse(await file.text())).root;
    } catch {
      return setNotice("That file is not a Pixel UI site");
    }
    if (isBlank(next)) return setNotice("That file is not a Pixel UI site");
    switchTo(next);
  };

  // the whole site rides in the link, so anyone can play it without an account or a server
  const share = async () => {
    const { url, short } = await shareLink(root, window.location.origin);
    // chat apps and mail clients can cut links much past this
    if (!short && url.length > 8000) setNotice("This link is long and some apps may cut it.");
    try {
      await navigator.clipboard.writeText(url);
      setCopied("link");
    } catch {
      window.open(url, "_blank", "noopener");
    }
  };

  // only the export items wait on the pro check, so the studio never does
  const router = useRouter();
  const [bought, setBought] = useState<ProCheck | null>(null);
  useEffect(() => {
    check.then(setBought);
  }, [check]);

  // anyone can design and share a link; the code leaves the studio only for pro buyers
  const [gate, setGate] = useState<Gate>(null);
  const unlocked = () => {
    if (bought === "out") setGate("sign-in");
    else if (bought === "no") setGate("pro");
    else if (bought !== "yes") setNotice(bought ? "Could not check Pro. Try again in a moment." : "Checking Pro. Try again in a moment.");
    if (bought === "unknown") router.refresh();
    return bought === "yes";
  };

  const downloadZip = () => {
    if (!unlocked()) return;
    const code = exportCode(root, true) ?? "";
    const files = { "site.tsx": code, "PROMPT.md": aiPrompt(root, code), "site.json": JSON.stringify({ version: VERSION, root }) };
    save(zip(files), `${siteName(root).toLowerCase().replace(/[^a-z0-9]+/g, "-")}.zip`);
  };

  const copyPrompt = async () => {
    if (!unlocked()) return;
    const prompt = aiPrompt(root, exportCode(root, true) ?? "");
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied("prompt");
    } catch {
      save(new Blob([prompt], { type: "text/markdown" }), "PROMPT.md");
    }
  };

  const [linking, setLinking] = useState(false);

  const select = (id: string | null, link?: string) => setSelection(id ? { id, link } : null);
  const edit = (id: string, fn: (n: Node) => Node) => setRoot(update(root, id, fn));

  const put = (kind: string, spot: Spot, place?: Place, component?: string, made?: Node) => {
    if (component && nestsIn(root, spot.parent, component)) return;
    const node = made ?? ((component && copyOf(root, component)) || build(kind));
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
    pick: (id) => {
      const now = picked(selection);
      const ids = now.includes(id) ? now.filter((x) => x !== id) : [...now, id];
      setSelection(ids.length ? { id: ids.at(-1)!, ids } : null);
    },
    removePicked: () => {
      // each removal runs on the tree the last one left
      let next = root;
      for (const id of picked(selection)) if (definition(find(next, id)?.node.kind ?? "")?.level !== "page") next = remove(next, id);
      setRoot(next);
      setSelection(null);
    },
    group: () => {
      const made = group(root, picked(selection));
      if (!made) return;
      setRoot(made.root);
      select(made.id);
    },
    ungroup: (id) => {
      const kids = find(root, id)?.node.slots.items?.map((k) => k.id) ?? [];
      const next = ungroup(root, id);
      if (!next) return;
      setRoot(next);
      setSelection(kids.length ? { id: kids[0], ids: kids } : null);
    },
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
            ? placeFromBoard(groupSize(after), slot.name)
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
      if (withKind && isPart(level)) page.slots.items = [{ ...build(withKind), place: { x: 0.5, y: 0.5 } }];
      const next = insert(root, root.id, "pages", pagesOf(root).length, page);
      if (!next) return;
      setRoot(next);
      select(page.id);
    },
  };

  // a click in the library lands somewhere sensible: by the selection if it fits there, else on the current page
  const add = (kind: string, component?: string, made?: Node) => {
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
    put(kind, spot, place, component, made);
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
      if (e.key === "Escape") {
        setSelection(null);
        setPicking(false);
      } else if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && key === "y") {
        e.preventDefault();
        redo();
      } else if (mod && key === "c" && selection && !selection.link) {
        clipboard.current = find(root, selection.id)?.node ?? null;
      } else if (mod && key === "v" && clipboard.current) {
        e.preventDefault();
        const copy = clone(clipboard.current);
        if (definition(copy.kind)?.level === "page") copy.props = { ...copy.props, name: `${String(copy.props.name ?? "Page")} copy` };
        add(copy.kind, undefined, copy);
      } else if (mod && key === "d" && selection) {
        e.preventDefault();
        actions.duplicate(selection.id);
      } else if (mod && key === "g" && selection) {
        e.preventDefault();
        if (e.shiftKey) actions.ungroup(selection.id);
        else actions.group();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selection) {
        e.preventDefault();
        if (selection.link) actions.removeLink(selection.id, selection.link);
        else if (picked(selection).length > 1) actions.removePicked();
        else actions.remove(selection.id);
      } else if (e.shiftKey && key === "p") setMode((m) => (m === "design" ? "prototype" : "design"));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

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
              onSelect={(id, add) => (add ? actions.pick(id) : select(id))}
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
            <p className="hidden rounded-2xl bg-muted/60 px-4 py-3 text-sm text-muted-foreground max-lg:block">
              The studio is made for a bigger screen. You can still look around and press Preview.
            </p>
            <div className="flex h-10 shrink-0 items-center gap-3 px-3">
              <div className="flex items-center gap-0.5">
                <Button size="icon" variant="ghost" aria-label="Undo (Ctrl Z)" disabled={!steps.back} onClick={undo}>
                  <Undo2 className="size-4" />
                </Button>
                <Button size="icon" variant="ghost" aria-label="Redo (Ctrl Shift Z)" disabled={!steps.forward} onClick={redo}>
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
              <div className="mx-auto w-56" title="Switch with Shift P">
                <Segmented label="Mode" options={["design", "prototype"]} value={mode} onChange={(v) => setMode(v as Mode)} />
              </div>
              <div className="flex items-center gap-1">
                <DropdownMenu
                  align="end"
                  trigger={
                    <Button size="sm" variant="ghost" aria-label={`Site: ${siteName(root)}${stored ? "" : ", not saved"}`}>
                      <FolderOpen className="size-3.5" />
                      <span className="max-w-32 truncate">{siteName(root)}</span>
                      {!stored && <span className="size-1.5 rounded-full bg-destructive" />}
                    </Button>
                  }
                  items={[
                    {
                      label: !stored
                        ? "Not saved: this browser blocks storage"
                        : cloud === "on"
                          ? "Saved on this device and your account"
                          : cloud === "failed"
                            ? "Saved on this device only: your account did not answer"
                            : "Saved on this device. Sign in to keep it in your account.",
                      disabled: true,
                    },
                    "separator",
                    ...sites.map((s, i) => ({
                      label: (
                        <span className="flex gap-2">
                          {siteName(s.root)}
                          <span className="text-muted-foreground">{new Date(s.saved).toLocaleDateString()}</span>
                        </span>
                      ),
                      icon: <FileText className="size-3.5" />,
                      onSelect: () => switchTo(s.root, sites.filter((_, j) => j !== i)),
                    })),
                    ...(sites.length ? ["separator" as const] : []),
                    {
                      label: "New site",
                      icon: <Plus className="size-3.5" />,
                      disabled: isBlank(root),
                      onSelect: () => {
                        switchTo(emptyDoc().root);
                        setPicking(true);
                      },
                    },
                    { label: "Open a file", icon: <Upload className="size-3.5" />, onSelect: () => fileInput.current?.click() },
                    "separator",
                    {
                      label: "Delete this site",
                      icon: <Trash2 className="size-3.5" />,
                      destructive: true,
                      disabled: isBlank(root) && !sites.length,
                      onSelect: () => setDeleting(true),
                    },
                  ]}
                />
                <Dialog
                  open={deleting}
                  onOpenChange={setDeleting}
                  title={`Delete ${siteName(root)}?`}
                  description={`It is removed from this device${cloud === "on" ? " and your account" : ""} for good.`}
                >
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" onClick={() => setDeleting(false)}>
                      Keep it
                    </Button>
                    <Button variant="destructive" onClick={deleteSite}>
                      Delete
                    </Button>
                  </div>
                </Dialog>
                <LinkLicense open={linking} onOpenChange={setLinking} />
                <input
                  ref={fileInput}
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={(e) => {
                    openFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <DropdownMenu
                  align="end"
                  trigger={
                    <Button size="sm" variant="ghost" aria-live="polite">
                      {copied ? <Check className="size-3.5" /> : <Share2 className="size-3.5" />}
                      {copied === "link" ? "Link copied" : copied === "prompt" ? "Prompt copied" : "Share"}
                    </Button>
                  }
                  items={[
                    { label: "Download zip", icon: <FileArchive className="size-3.5" />, onSelect: downloadZip },
                    { label: "Copy AI prompt", icon: <Sparkles className="size-3.5" />, onSelect: copyPrompt },
                    { label: "Copy link", icon: <Link2 className="size-3.5" />, onSelect: share },
                    ...(bought === "no"
                      ? [{ label: "Link your license key", icon: <KeyRound className="size-3.5" />, onSelect: () => setLinking(true) }]
                      : []),
                  ]}
                />
                <ShareGate gate={gate} onClose={() => setGate(null)} />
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
              {notice && (
                <p
                  role="status"
                  className="absolute bottom-4 left-1/2 z-30 w-max max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-full bg-popover/95 px-4 py-2 text-[13px] font-medium shadow-xl backdrop-blur"
                >
                  {notice}
                </p>
              )}
              {offer && (
                <div
                  role="group"
                  aria-label={`Open ${offer.name}`}
                  className="absolute top-4 left-1/2 z-30 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 flex-wrap items-center gap-x-4 gap-y-2 rounded-[22px] bg-popover/95 py-2 pr-2 pl-5 shadow-xl backdrop-blur"
                >
                  <p className="text-[13px] font-medium">
                    Open {offer.name}? <span className="text-muted-foreground">Yours moves to the sites menu.</span>
                  </p>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => setOffer(undefined)}>
                      Keep mine
                    </Button>
                    <Button size="sm" onClick={() => switchTo(offer.make())}>
                      Replace
                    </Button>
                  </div>
                </div>
              )}
              {isBlank(root) && picking && (
                <div className="pointer-events-none absolute inset-0 grid place-items-center p-6">
                  <div
                    role="dialog"
                    aria-labelledby="studio-templates"
                    className="pointer-events-auto relative flex max-h-full w-full max-w-2xl flex-col items-center gap-3 overflow-y-auto rounded-[32px] bg-popover/90 px-10 py-9 text-center shadow-xl backdrop-blur"
                  >
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label="Close and start from a blank page"
                      onClick={() => setPicking(false)}
                      className="absolute top-4 right-4"
                    >
                      <X className="size-4" />
                    </Button>
                    <h1 id="studio-templates" className="font-serif text-4xl font-normal tracking-tight sm:text-5xl">
                      Start with a <span className="italic">template</span>
                    </h1>
                    <p className="max-w-sm text-sm font-medium text-muted-foreground">
                      Every page comes linked and every part is yours to change. Close this to start from a blank page.
                    </p>
                    <div className="mt-2 flex w-full flex-wrap justify-center gap-3">
                      {TEMPLATES.map((t) => (
                        // a div, since the live preview inside holds buttons of its own
                        <div
                          key={t.id}
                          role="button"
                          tabIndex={0}
                          aria-label={`Start with ${t.name}`}
                          onClick={() => setRoot(t.make())}
                          onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setRoot(t.make()))}
                          className="flex w-64 cursor-pointer flex-col gap-2 rounded-[36px] bg-muted/60 p-2 text-left outline-none transition-[background-color,transform] duration-150 hover:bg-muted focus-visible:ring-2 focus-visible:ring-brand/50 active:scale-[0.98]"
                        >
                          <TemplatePreview id={t.id} />
                          <span className="flex flex-col gap-1 px-3 pb-2">
                            <span className="text-[13px] font-semibold">{t.name}</span>
                            <span className="text-xs leading-relaxed text-muted-foreground">{t.description}</span>
                          </span>
                        </div>
                      ))}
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

export type ProCheck = ProStatus;

