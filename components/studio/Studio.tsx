"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Play, Redo2, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BLANK, canFlyInto, entry, triggers } from "@/components/studio/catalog";
import { uid } from "@/components/studio/live";
import StudioCanvas, { type CanvasActions, type Mode, type Selection } from "@/components/studio/StudioCanvas";
import StudioInspector, { Segmented } from "@/components/studio/StudioInspector";
import StudioLibrary, { DRAG } from "@/components/studio/StudioLibrary";
import StudioPreview from "@/components/studio/StudioPreview";
import {
  parsePage,
  withoutSection,
  type StudioElement,
  type StudioItem,
  type StudioLink,
  type StudioSection,
  type StudioValue,
} from "@/lib/studio";

const STORE = "pixel-ui:studio:v2";

// quick adds take the first free spot so they never land on top of each other
const SLOTS = [0.5, 0.25, 0.75].flatMap((y) => [0.5, 0.25, 0.75].map((x) => [x, y]));

function load() {
  try {
    return parsePage(JSON.parse(localStorage.getItem(STORE) ?? "[]"), (id) => !!entry(id));
  } catch {
    return [];
  }
}

const editable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

const newSection = (entryId: string): StudioSection => ({
  id: uid(),
  entry: entryId,
  name: "",
  props: {},
  sounds: {},
  links: [],
  elements: [],
});

const newElement = (entryId: string, x: number, y: number): StudioElement => ({
  id: uid(),
  entry: entryId,
  props: {},
  sounds: {},
  links: [],
  x,
  y,
});

const flyLink = (to: string): StudioLink => ({
  id: uid(),
  trigger: "exit",
  to,
  transition: "fly-through",
  duration: 1000,
  easing: "ease-in-out",
  delay: 0,
});

// a screen dropped right after one that can fly into it is linked straight away, since that is why it was placed there
const insertSection = (list: StudioSection[], section: StudioSection, at: number) => {
  const next = [...list.slice(0, at), section, ...list.slice(at)];
  return next.map((s, i) => {
    const after = next[i + 1];
    const touched = s === section || after === section;
    const free = !s.links.some((l) => l.trigger === "exit");
    return touched && after && free && canFlyInto(s.entry, after.entry) ? { ...s, links: [...s.links, flyLink(after.id)] } : s;
  });
};

const copyElement = (el: StudioElement, dx = 0, dy = 0): StudioElement => ({
  ...el,
  id: uid(),
  x: Math.min(1, el.x + dx),
  y: Math.min(1, el.y + dy),
  links: el.links.map((l) => ({ ...l, id: uid() })),
});

// edits are grouped when they land within this window, so one drag is one undo
const BATCH = 500;

export default function Studio() {
  const [sections, setSections] = useState<StudioSection[]>(load);
  const [selection, setSelection] = useState<Selection>(null);
  const [mode, setMode] = useState<Mode>("design");
  const [dragging, setDragging] = useState<keyof typeof DRAG | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [clearing, setClearing] = useState(false);
  const history = useRef({ past: [] as StudioSection[][], future: [] as StudioSection[][], last: sections, at: 0, skip: false });

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(sections));
    } catch {
      // storage can be blocked; the page still works for this visit
    }
    const h = history.current;
    if (h.last === sections) return;
    if (h.skip) h.skip = false;
    else {
      const now = Date.now();
      if (now - h.at > BATCH) h.past = [...h.past.slice(-99), h.last];
      h.at = now;
      h.future = [];
    }
    h.last = sections;
  }, [sections]);

  const undo = () => {
    const h = history.current;
    const prev = h.past.pop();
    if (!prev) return;
    h.future.push(sections);
    h.skip = true;
    setSections(prev);
  };

  const redo = () => {
    const h = history.current;
    const next = h.future.pop();
    if (!next) return;
    h.past.push(sections);
    h.skip = true;
    setSections(next);
  };

  useEffect(() => {
    if (!clearing) return;
    const timer = setTimeout(() => setClearing(false), 3000);
    return () => clearTimeout(timer);
  }, [clearing]);

  const editSection = (id: string, fn: (s: StudioSection) => StudioSection) =>
    setSections((list) => list.map((s) => (s.id === id ? fn(s) : s)));

  const editElement = (sectionId: string, id: string, fn: (e: StudioElement) => StudioElement) =>
    editSection(sectionId, (s) => ({ ...s, elements: s.elements.map((e) => (e.id === id ? fn(e) : e)) }));

  const editItem = (sectionId: string, elementId: string | undefined, fn: (i: StudioItem) => Partial<StudioItem>) =>
    elementId ? editElement(sectionId, elementId, (e) => ({ ...e, ...fn(e) })) : editSection(sectionId, (s) => ({ ...s, ...fn(s) }));

  const actions: CanvasActions = {
    select: setSelection,
    addSection: (entryId, at) => {
      const section = newSection(entryId);
      setSections((list) => insertSection(list, section, at));
      setSelection({ section: section.id });
    },
    moveSection: (id, at) =>
      setSections((list) => {
        const from = list.findIndex((s) => s.id === id);
        if (from < 0) return list;
        const rest = list.filter((s) => s.id !== id);
        rest.splice(from < at ? at - 1 : at, 0, list[from]);
        return rest;
      }),
    removeSection: (id) => {
      setSections((list) => withoutSection(list, id));
      setSelection((sel) => (sel?.section === id ? null : sel));
    },
    duplicateSection: (id) => {
      const copy = uid();
      setSections((list) => {
        const i = list.findIndex((s) => s.id === id);
        if (i < 0) return list;
        const s = list[i];
        const dup = { ...s, id: copy, name: s.name && `${s.name} copy`, links: s.links.map((l) => ({ ...l, id: uid() })), elements: s.elements.map((e) => copyElement(e)) };
        return [...list.slice(0, i + 1), dup, ...list.slice(i + 1)];
      });
      setSelection({ section: copy });
    },
    renameSection: (id, name) => editSection(id, (s) => ({ ...s, name })),
    addElement: (entryId, sectionId, x, y) => {
      const el = newElement(entryId, x, y);
      if (sectionId) {
        editSection(sectionId, (s) => ({ ...s, elements: [...s.elements, el] }));
        return setSelection({ section: sectionId, element: el.id });
      }
      const section = { ...newSection(BLANK), elements: [el] };
      setSections((list) => [...list, section]);
      setSelection({ section: section.id, element: el.id });
    },
    moveElement: (sectionId, id, x, y) => editElement(sectionId, id, (e) => ({ ...e, x, y })),
    transferElement: (sectionId, id, toSectionId, x, y) =>
      setSections((list) => {
        const el = list.find((s) => s.id === sectionId)?.elements.find((e) => e.id === id);
        if (!el) return list;
        return list.map((s) =>
          s.id === sectionId
            ? { ...s, elements: s.elements.filter((e) => e.id !== id) }
            : s.id === toSectionId
              ? { ...s, elements: [...s.elements, { ...el, x, y }] }
              : s,
        );
      }),
    duplicateElement: (sectionId, id) => {
      const s = sections.find((s) => s.id === sectionId);
      const el = s?.elements.find((e) => e.id === id);
      if (!el) return;
      const copy = copyElement(el, 0.04, 0.06);
      editSection(sectionId, (s) => ({ ...s, elements: [...s.elements, copy] }));
      setSelection({ section: sectionId, element: copy.id });
    },
    removeElement: (sectionId, id) => {
      editSection(sectionId, (s) => ({ ...s, elements: s.elements.filter((e) => e.id !== id) }));
      setSelection((sel) => (sel?.element === id ? { section: sectionId } : sel));
    },
    setSound: (sectionId, elementId, event, name) =>
      editElement(sectionId, elementId, (e) => ({ ...e, sounds: { ...e.sounds, [event]: name } })),
    addLink: (sectionId, elementId, to) => {
      const section = sections.find((s) => s.id === sectionId);
      const source = elementId ? section?.elements.find((e) => e.id === elementId) : section;
      const e = source && entry(source.entry);
      if (!section || !source || !e) return;
      const fresh = to ? undefined : newSection(BLANK);
      const dest = to ?? fresh!.id;
      const options = triggers(e);
      const trigger = options.find((t) => !source.links.some((l) => l.trigger === t)) ?? options[0];
      const fly = !elementId && trigger === "exit" && canFlyInto(section.entry, sections.find((s) => s.id === dest)?.entry ?? "");
      const link: StudioLink = fly
        ? { ...flyLink(dest), trigger }
        : { id: uid(), trigger, to: dest, transition: "dissolve", duration: 400, easing: "ease-out", delay: trigger === "after-delay" ? 2000 : 0 };
      if (fresh) setSections((list) => [...list, fresh]);
      editItem(sectionId, elementId, (i) => ({ links: [...i.links, link] }));
      setSelection({ section: sectionId, element: elementId, link: link.id });
    },
  };

  const sectionIndex = sections.findIndex((s) => s.id === selection?.section);
  const selectedSection = sections[sectionIndex];
  const selectedElement = selectedSection?.elements.find((e) => e.id === selection?.element);
  const selectedItem = selectedElement ?? selectedSection;

  const removeSelected = () => {
    if (!selectedSection) return;
    if (selection?.link && selectedItem) {
      editItem(selectedSection.id, selectedElement?.id, (i) => ({ links: i.links.filter((l) => l.id !== selection.link) }));
      setSelection({ section: selectedSection.id, element: selectedElement?.id });
    } else if (selectedElement) actions.removeElement(selectedSection.id, selectedElement.id);
    else actions.removeSection(selectedSection.id);
  };

  const duplicateSelected = () => {
    if (selectedElement && selectedSection) actions.duplicateElement(selectedSection.id, selectedElement.id);
    else if (selectedSection) actions.duplicateSection(selectedSection.id);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (previewing || editable(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      if (e.key === "Escape") setSelection(null);
      else if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateSelected();
      } else if ((e.key === "Delete" || e.key === "Backspace") && selection) {
        e.preventDefault();
        removeSelected();
      } else if (e.shiftKey && e.key.toLowerCase() === "p") setMode((m) => (m === "design" ? "prototype" : "design"));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const add = (entryId: string) => {
    if (entry(entryId)?.kind === "section") {
      return actions.addSection(entryId, sectionIndex >= 0 ? sectionIndex + 1 : sections.length);
    }
    const target = selectedSection ?? sections.at(-1);
    if (!target) return actions.addElement(entryId, null, 0.5, 0.5);
    const [x, y] = SLOTS.find(([sx, sy]) => target.elements.every((e) => Math.hypot(e.x - sx, e.y - sy) > 0.15)) ?? SLOTS[0];
    actions.addElement(entryId, target.id, x, y);
  };

  const patch = (fn: (item: StudioItem) => Partial<StudioItem>) => {
    if (selectedSection) editItem(selectedSection.id, selectedElement?.id, fn);
  };

  const addInteraction = () => {
    if (!selectedSection) return;
    const next = sections[sectionIndex + 1] ?? sections.find((s) => s.id !== selectedSection.id);
    actions.addLink(selectedSection.id, selectedElement?.id, next?.id ?? null);
  };

  const linkCount = sections.reduce((n, s) => n + s.links.length + s.elements.reduce((m, e) => m + e.links.length, 0), 0);

  return (
    <>
      <AnimatePresence>
        {previewing && <StudioPreview sections={sections} start={selectedSection?.id} onOpenChange={setPreviewing} />}
      </AnimatePresence>

      {/* the live board unmounts during the preview so its webgl contexts are freed */}
      {!previewing && (
        <div className="flex h-svh gap-2 overflow-hidden bg-background p-2 text-foreground max-lg:h-auto max-lg:min-h-svh max-lg:flex-col max-lg:overflow-visible">
          <aside className="flex w-[272px] shrink-0 flex-col p-4 max-lg:h-[50svh] max-lg:w-full">
            <StudioLibrary
              sections={sections}
              selection={selection}
              onSelect={setSelection}
              onAdd={add}
              onDragging={setDragging}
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
              <p className="text-[13px] font-medium text-muted-foreground max-xl:hidden">
                {sections.length} {sections.length === 1 ? "screen" : "screens"}, {linkCount}{" "}
                {linkCount === 1 ? "interaction" : "interactions"}
              </p>
              <div className="mx-auto w-56">
                <Segmented label="Mode" options={["design", "prototype"]} value={mode} onChange={(v) => setMode(v as Mode)} />
              </div>
              <div className="flex items-center gap-2">
                {sections.length > 0 && (
                  <Button
                    size="sm"
                    variant={clearing ? "destructive" : "ghost"}
                    onClick={() => {
                      if (!clearing) return setClearing(true);
                      setSections([]);
                      setSelection(null);
                      setClearing(false);
                    }}
                  >
                    {clearing ? "Click again to clear" : "Clear"}
                  </Button>
                )}
                <Button size="sm" disabled={!sections.length} onClick={() => setPreviewing(true)}>
                  <Play className="size-3.5 fill-current" />
                  Preview
                </Button>
              </div>
            </div>

            <div
              onDragOver={(e) => !sections.length && e.dataTransfer.types.length > 0 && e.preventDefault()}
              onDrop={(e) => {
                if (sections.length) return;
                const sectionId = e.dataTransfer.getData(DRAG.section);
                const elementId = e.dataTransfer.getData(DRAG.element);
                if (sectionId) actions.addSection(sectionId, 0);
                else if (elementId) add(elementId);
              }}
              style={{ cornerShape: "squircle" } as React.CSSProperties}
              className="relative min-h-0 flex-1 overflow-hidden rounded-[45px] bg-card max-lg:min-h-[70svh]"
            >
              {sections.length ? (
                <StudioCanvas sections={sections} selection={selection} mode={mode} dragging={dragging} actions={actions} />
              ) : (
                <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 p-6 text-center">
                  <h1 className="font-serif text-4xl font-normal tracking-tight sm:text-5xl">
                    Build a <span className="italic">flow</span>
                  </h1>
                  <p className="max-w-sm text-sm font-medium text-muted-foreground">
                    Drag screens in, drop real components on them, then wire them together in Prototype.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <Button size="sm" onClick={() => setSections(starter())}>
                      Sign in flow
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        actions.addSection("dimension-hero", 0);
                        actions.addSection("gallery-corridor", 1);
                      }}
                    >
                      Hero into corridor
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => actions.addSection(BLANK, 0)}>
                      Blank screen
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </main>

          <aside className="no-scrollbar w-[300px] shrink-0 overflow-y-auto rounded-2xl bg-background max-lg:w-full">
            <StudioInspector
              key={selection?.element ?? selection?.section ?? "none"}
              mode={mode}
              item={selectedItem}
              section={selectedSection}
              sections={sections}
              link={selection?.link}
              onSelectLink={(link) => selectedSection && setSelection({ section: selectedSection.id, element: selectedElement?.id, link })}
              onProp={(name: string, value: StudioValue) => patch((item) => ({ props: { ...item.props, [name]: value } }))}
              onSound={(event, name) =>
                patch((item) => {
                  const sounds = { ...item.sounds };
                  if (name) sounds[event] = name;
                  else delete sounds[event];
                  return { sounds };
                })
              }
              onName={(name) => selectedSection && actions.renameSection(selectedSection.id, name)}
              onAddLink={addInteraction}
              onLink={(id, change) => patch((item) => ({ links: item.links.map((l) => (l.id === id ? { ...l, ...change } : l)) }))}
              onRemoveLink={(id) => patch((item) => ({ links: item.links.filter((l) => l.id !== id) }))}
              onDuplicate={duplicateSelected}
              onRemove={removeSelected}
            />
          </aside>
        </div>
      )}
    </>
  );
}

// a ready flow that shows off triggers: a code that verifies moves on, a welcome that waits, then a way back
function starter(): StudioSection[] {
  const signIn = { ...newSection(BLANK), name: "Sign in", props: { surface: "card" } };
  const welcome = { ...newSection("ascii-jellyfish"), name: "Welcome" };
  const otp = newElement("otp-input", 0.5, 0.5);
  const passkey = newElement("passkey-button", 0.5, 0.75);
  const title = { ...newElement("comic-glitch-text", 0.5, 0.22), props: { text: "Welcome back", loop: false } };
  const back = { ...newElement("button", 0.5, 0.82), props: { label: "Sign out", variant: "secondary" } };
  const go = (to: string, trigger: string, transition: StudioLink["transition"], delay = 0): StudioLink => ({
    id: uid(),
    trigger,
    to,
    transition,
    duration: 600,
    easing: "ease-in-out",
    delay,
  });
  otp.links = [go(welcome.id, "success", "push-left", 500)];
  passkey.links = [go(welcome.id, "verified", "zoom-in", 300)];
  back.links = [go("back", "press", "push-right")];
  signIn.elements = [otp, passkey];
  welcome.elements = [title, back];
  return [signIn, welcome];
}
