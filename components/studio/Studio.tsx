"use client";

import { useEffect, useState } from "react";
import { AnimatePresence } from "motion/react";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BLANK, canConnect, entry } from "@/components/studio/catalog";
import { uid } from "@/components/studio/live";
import StudioCanvas, { type CanvasActions, type Selection } from "@/components/studio/StudioCanvas";
import StudioInspector from "@/components/studio/StudioInspector";
import StudioLibrary, { DRAG } from "@/components/studio/StudioLibrary";
import StudioPreview from "@/components/studio/StudioPreview";
import { parsePage, type StudioElement, type StudioSection, type StudioValue } from "@/lib/studio";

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

const newSection = (entryId: string): StudioSection => ({
  id: uid(),
  entry: entryId,
  props: {},
  sounds: {},
  elements: [],
  connect: false,
});

const newElement = (entryId: string, x: number, y: number): StudioElement => ({
  id: uid(),
  entry: entryId,
  props: {},
  sounds: {},
  x,
  y,
});

// a new neighbour that can take the hand-off is connected straight away, since that is why it was placed there
const insertSection = (list: StudioSection[], section: StudioSection, at: number) => {
  const next = [...list.slice(0, at), section, ...list.slice(at)];
  return next.map((s, i) => {
    const after = next[i + 1];
    const touched = s === section || after === section;
    return touched && after && canConnect(s.entry, after.entry) ? { ...s, connect: true } : s;
  });
};

export default function Studio() {
  const [sections, setSections] = useState<StudioSection[]>(load);
  const [selection, setSelection] = useState<Selection>(null);
  const [dragging, setDragging] = useState<keyof typeof DRAG | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(sections));
    } catch {
      // storage can be blocked; the page still works for this visit
    }
  }, [sections]);

  useEffect(() => {
    if (!clearing) return;
    const timer = setTimeout(() => setClearing(false), 3000);
    return () => clearTimeout(timer);
  }, [clearing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setSelection(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const editSection = (id: string, fn: (s: StudioSection) => StudioSection) =>
    setSections((list) => list.map((s) => (s.id === id ? fn(s) : s)));

  const editElement = (sectionId: string, id: string, fn: (e: StudioElement) => StudioElement) =>
    editSection(sectionId, (s) => ({ ...s, elements: s.elements.map((e) => (e.id === id ? fn(e) : e)) }));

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
    shiftSection: (id, by) =>
      setSections((list) => {
        const from = list.findIndex((s) => s.id === id);
        const to = from + by;
        if (from < 0 || to < 0 || to >= list.length) return list;
        const next = list.slice();
        [next[from], next[to]] = [next[to], next[from]];
        return next;
      }),
    removeSection: (id) => {
      setSections((list) => list.filter((s) => s.id !== id));
      setSelection((sel) => (sel?.section === id ? null : sel));
    },
    connect: (id, on) => editSection(id, (s) => ({ ...s, connect: on })),
    addElement: (entryId, sectionId, x, y) => {
      const el = newElement(entryId, x, y);
      editSection(sectionId, (s) => ({ ...s, elements: [...s.elements, el] }));
      setSelection({ section: sectionId, element: el.id });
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
      const copy = uid();
      editSection(sectionId, (s) => {
        const el = s.elements.find((e) => e.id === id);
        if (!el) return s;
        return { ...s, elements: [...s.elements, { ...el, id: copy, x: Math.min(1, el.x + 0.04), y: Math.min(1, el.y + 0.06) }] };
      });
      setSelection({ section: sectionId, element: copy });
    },
    removeElement: (sectionId, id) => {
      editSection(sectionId, (s) => ({ ...s, elements: s.elements.filter((e) => e.id !== id) }));
      setSelection((sel) => (sel?.element === id ? { section: sectionId } : sel));
    },
    setSound: (sectionId, elementId, event, name) =>
      editElement(sectionId, elementId, (e) => ({ ...e, sounds: { ...e.sounds, [event]: name } })),
  };

  const sectionIndex = sections.findIndex((s) => s.id === selection?.section);
  const selectedSection = sections[sectionIndex];
  const selectedElement = selectedSection?.elements.find((e) => e.id === selection?.element);

  const add = (entryId: string) => {
    if (entry(entryId)?.kind === "section") {
      return actions.addSection(entryId, sectionIndex >= 0 ? sectionIndex + 1 : sections.length);
    }
    const target = selectedSection ?? sections.at(-1);
    if (target) {
      const [x, y] = SLOTS.find(([sx, sy]) => target.elements.every((e) => Math.hypot(e.x - sx, e.y - sy) > 0.15)) ?? SLOTS[0];
      return actions.addElement(entryId, target.id, x, y);
    }
    const section = newSection(BLANK);
    const el = newElement(entryId, 0.5, 0.5);
    setSections([{ ...section, elements: [el] }]);
    setSelection({ section: section.id, element: el.id });
  };

  const patch = (fn: (item: { props: Record<string, StudioValue>; sounds: Record<string, string> }) => object) => {
    if (!selectedSection) return;
    if (selectedElement) editElement(selectedSection.id, selectedElement.id, (e) => ({ ...e, ...fn(e) }));
    else editSection(selectedSection.id, (s) => ({ ...s, ...fn(s) }));
  };

  const elementCount = sections.reduce((n, s) => n + s.elements.length, 0);

  return (
    <>
      <AnimatePresence>
        {previewing && <StudioPreview sections={sections} onOpenChange={setPreviewing} />}
      </AnimatePresence>

      {/* the live canvas unmounts during the preview so its webgl contexts are freed */}
      {!previewing && (
        <div className="flex h-svh gap-2 overflow-hidden bg-background p-2 text-foreground max-lg:h-auto max-lg:min-h-svh max-lg:flex-col max-lg:overflow-visible">
          <aside className="flex w-[272px] shrink-0 flex-col p-4 max-lg:h-[50svh] max-lg:w-full">
            <StudioLibrary onAdd={add} onDragging={setDragging} />
          </aside>

          <main className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex h-10 shrink-0 items-center gap-3 px-3">
              <p className="text-[13px] font-medium text-muted-foreground">
                {sections.length} {sections.length === 1 ? "section" : "sections"}, {elementCount}{" "}
                {elementCount === 1 ? "element" : "elements"}
              </p>
              <div className="ml-auto flex items-center gap-2">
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
                  <Eye className="size-4" />
                  Preview
                </Button>
              </div>
            </div>

            <div
              onClick={(e) => e.target === e.currentTarget && setSelection(null)}
              onDragOver={(e) => !sections.length && e.dataTransfer.types.length > 0 && e.preventDefault()}
              onDrop={(e) => {
                if (sections.length) return;
                const sectionId = e.dataTransfer.getData(DRAG.section);
                const elementId = e.dataTransfer.getData(DRAG.element);
                if (sectionId) actions.addSection(sectionId, 0);
                else if (elementId) add(elementId);
              }}
              style={{ cornerShape: "squircle" } as React.CSSProperties}
              className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto rounded-[45px] bg-card p-6 max-lg:min-h-[70svh]"
            >
              {sections.length ? (
                <StudioCanvas sections={sections} selection={selection} dragging={dragging} actions={actions} />
              ) : (
                <div className="flex h-full min-h-[420px] flex-col items-center justify-center gap-3 text-center">
                  <h1 className="font-serif text-4xl font-normal tracking-tight sm:text-5xl">
                    Build a <span className="italic">page</span>
                  </h1>
                  <p className="max-w-sm text-sm font-medium text-muted-foreground">
                    Drag a section here, then drop primitives and components anywhere on it.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => {
                        actions.addSection("dimension-hero", 0);
                        actions.addSection("gallery-corridor", 1);
                      }}
                    >
                      Hero into corridor
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => actions.addSection(BLANK, 0)}>
                      Blank section
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </main>

          <aside className="no-scrollbar w-[300px] shrink-0 overflow-y-auto rounded-2xl bg-background max-lg:w-full">
            <StudioInspector
              key={selection?.element ?? selection?.section ?? "none"}
              item={selectedElement ?? selectedSection}
              sections={sections}
              onProp={(name, value) => patch((item) => ({ props: { ...item.props, [name]: value } }))}
              onSound={(event, name) =>
                patch((item) => {
                  const sounds = { ...item.sounds };
                  if (name) sounds[event] = name;
                  else delete sounds[event];
                  return { sounds };
                })
              }
              onConnect={(on) => selectedSection && actions.connect(selectedSection.id, on)}
              onAddAfter={(entryId) => actions.addSection(entryId, sectionIndex + 1)}
              onDuplicate={
                selectedElement && selectedSection
                  ? () => actions.duplicateElement(selectedSection.id, selectedElement.id)
                  : undefined
              }
              onRemove={() => {
                if (selectedElement && selectedSection) actions.removeElement(selectedSection.id, selectedElement.id);
                else if (selectedSection) actions.removeSection(selectedSection.id);
              }}
            />
          </aside>
        </div>
      )}
    </>
  );
}
