"use client";

import { useEffect, useState, type DragEvent, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import { ArrowDown, ArrowLeft, ArrowUp, Eye, GripVertical, Link2, Play, Plus, Trash2, Volume2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ENTRIES, entry, type StudioKind } from "@/components/studio/catalog";
import { BlockBody, SOUND_NAMES, newBlock, play } from "@/components/studio/blocks";
import type { Block } from "@/lib/studio";
import StudioPreview from "@/components/studio/StudioPreview";

const STORE = "pixel-ui:studio";
const BLOCK = "application/x-studio-block";
const SOUND = "application/x-studio-sound";

type Tab = StudioKind | "sound";

const TABS: { id: Tab; label: string }[] = [
  { id: "component", label: "Components" },
  { id: "primitive", label: "Primitives" },
  { id: "sound", label: "Sounds" },
];

function load(): Block[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORE) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((b): b is Block => typeof b?.id === "string" && typeof b?.entry === "string" && !!entry(b.entry))
      .map((b) => ({ ...b, fields: { ...b.fields }, link: b.link === "flow" ? "flow" : "stack" }));
  } catch {
    return [];
  }
}

const accepts = (e: DragEvent, type: string) => e.dataTransfer.types.includes(type);

function Gap({
  at,
  dragging,
  onDrop,
  children,
}: {
  at: number;
  dragging: boolean;
  onDrop: (at: number, data: string) => void;
  children?: ReactNode;
}) {
  const [over, setOver] = useState(false);

  return (
    <div
      onDragOver={(e) => {
        if (!accepts(e, BLOCK)) return;
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        setOver(false);
        const data = e.dataTransfer.getData(BLOCK);
        if (!data) return;
        e.preventDefault();
        onDrop(at, data);
      }}
      className={cn("relative flex items-center justify-center transition-[min-height]", dragging ? "min-h-14" : "min-h-8")}
    >
      <div
        className={cn(
          "absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full transition-colors",
          over ? "bg-primary" : dragging ? "bg-border" : "bg-transparent",
        )}
      />
      {children}
    </div>
  );
}

function SoundChip({ name, onClear }: { name: string; onClear: () => void }) {
  return (
    <span className="flex items-center gap-1 rounded-full bg-muted py-0.5 pr-1 pl-2 text-[11px] font-medium">
      <Volume2 className="size-3" />
      {name}
      <button
        type="button"
        aria-label={`Remove the ${name} sound`}
        onClick={(e) => {
          e.stopPropagation();
          onClear();
        }}
        className="grid size-4 place-items-center rounded-full hover:bg-background"
      >
        <X className="size-3" />
      </button>
    </span>
  );
}

export default function Studio() {
  const [blocks, setBlocks] = useState<Block[]>(load);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("component");
  const [query, setQuery] = useState("");
  const [dragging, setDragging] = useState<"block" | "sound" | null>(null);
  const [soundOver, setSoundOver] = useState<string | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(blocks));
    } catch {
      // storage can be blocked; the studio still works for this visit
    }
  }, [blocks]);

  useEffect(() => {
    if (!clearing) return;
    const timer = setTimeout(() => setClearing(false), 3000);
    return () => clearTimeout(timer);
  }, [clearing]);

  const update = (id: string, patch: Partial<Block>) =>
    setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));

  const add = (id: string, at = blocks.length) => {
    const block = newBlock(id);
    setBlocks((bs) => [...bs.slice(0, at), block, ...bs.slice(at)]);
    setSelected(block.id);
  };

  const drop = (at: number, data: string) => {
    const { add: id, move } = JSON.parse(data) as { add?: string; move?: string };
    if (id && entry(id)) return add(id, at);
    setBlocks((bs) => {
      const from = bs.findIndex((b) => b.id === move);
      if (from < 0) return bs;
      const next = bs.filter((b) => b.id !== move);
      next.splice(from < at ? at - 1 : at, 0, bs[from]);
      return next;
    });
  };

  const shift = (id: string, by: number) =>
    setBlocks((bs) => {
      const from = bs.findIndex((b) => b.id === id);
      const to = from + by;
      if (to < 0 || to >= bs.length) return bs;
      const next = bs.slice();
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });

  const remove = (id: string) => {
    setBlocks((bs) => bs.filter((b) => b.id !== id));
    if (selected === id) setSelected(null);
  };

  const dropSound = (e: DragEvent, apply: (name: string) => void) => {
    const name = e.dataTransfer.getData(SOUND);
    setSoundOver(null);
    if (!name) return;
    e.preventDefault();
    play(name);
    apply(name);
  };

  const startDrag = (e: DragEvent, type: string, data: string, kind: "block" | "sound") => {
    e.dataTransfer.setData(type, data);
    e.dataTransfer.effectAllowed = "copyMove";
    setDragging(kind);
  };

  const q = query.trim().toLowerCase();
  const items = ENTRIES.filter((e) => e.kind === tab && e.name.toLowerCase().includes(q));
  const sounds = SOUND_NAMES.filter((n) => n.includes(q));
  const current = blocks.find((b) => b.id === selected);
  const currentEntry = current && entry(current.entry);
  const currentIndex = current ? blocks.indexOf(current) : -1;

  return (
    <>
      <AnimatePresence>
        {previewing && <StudioPreview blocks={blocks} onOpenChange={setPreviewing} />}
      </AnimatePresence>

      {/* the live canvas unmounts during the preview so its webgl contexts are freed */}
      {!previewing && (
        <div className="flex min-h-svh flex-col bg-background text-foreground lg:h-svh">
          <header className="flex h-14 shrink-0 items-center gap-3 border-b px-4">
            <Link
              href="/"
              aria-label="Back to Pixel UI"
              className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <h1 className="text-sm font-semibold">Studio</h1>
            <span className="text-xs text-muted-foreground">
              {blocks.length} {blocks.length === 1 ? "block" : "blocks"}
            </span>
            <div className="ml-auto flex items-center gap-2">
              {blocks.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (!clearing) return setClearing(true);
                    setBlocks([]);
                    setSelected(null);
                    setClearing(false);
                  }}
                  className={cn(
                    "h-8 rounded-full px-3 text-xs font-medium transition-colors",
                    clearing ? "bg-destructive text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                  )}
                >
                  {clearing ? "Click again to clear" : "Clear"}
                </button>
              )}
              <button
                type="button"
                disabled={!blocks.length}
                onClick={() => setPreviewing(true)}
                className="flex h-8 items-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-medium text-background transition-opacity disabled:opacity-40"
              >
                <Eye className="size-3.5" />
                Preview
              </button>
            </div>
          </header>

          <div className="grid min-h-0 flex-1 lg:grid-cols-[16rem_minmax(0,1fr)_18rem]">
            <aside className="flex min-h-0 flex-col border-b lg:border-r lg:border-b-0">
              <div className="flex gap-1 p-3 pb-2">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={tab === t.id}
                    onClick={() => setTab(t.id)}
                    className="h-7 flex-1 rounded-full text-xs font-medium text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-muted aria-pressed:text-foreground"
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <div className="px-3 pb-2">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search"
                  aria-label={`Search ${TABS.find((t) => t.id === tab)?.label.toLowerCase()}`}
                  className="h-8 w-full rounded-lg border bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>
              <ul className="max-h-72 min-h-0 flex-1 overflow-y-auto px-2 pb-3 lg:max-h-none">
                {tab !== "sound" &&
                  items.map((item) => (
                    <li
                      key={item.id}
                      draggable
                      onDragStart={(e) => startDrag(e, BLOCK, JSON.stringify({ add: item.id }), "block")}
                      onDragEnd={() => setDragging(null)}
                      className="group flex cursor-grab items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted active:cursor-grabbing"
                    >
                      <GripVertical className="size-3.5 shrink-0 text-muted-foreground" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{item.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{item.description}</p>
                      </div>
                      <button
                        type="button"
                        aria-label={`Add ${item.name}`}
                        onClick={() => add(item.id)}
                        className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                      >
                        <Plus className="size-4" />
                      </button>
                    </li>
                  ))}
                {tab === "sound" && !SOUND_NAMES.length && (
                  <li className="px-2 py-6 text-center text-xs leading-relaxed text-muted-foreground">
                    Sounds load from the Pro repo, which is not in this build.{" "}
                    <Link href="/sounds" className="underline underline-offset-4">
                      Hear them
                    </Link>
                  </li>
                )}
                {tab === "sound" &&
                  sounds.map((name) => (
                    <li
                      key={name}
                      draggable
                      onDragStart={(e) => startDrag(e, SOUND, name, "sound")}
                      onDragEnd={() => setDragging(null)}
                      className="flex cursor-grab items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted active:cursor-grabbing"
                    >
                      <button
                        type="button"
                        aria-label={`Play ${name}`}
                        onClick={() => play(name)}
                        className="grid size-7 shrink-0 place-items-center rounded-full bg-muted hover:bg-background"
                      >
                        <Play className="size-3" />
                      </button>
                      <span className="flex-1 truncate text-sm">{name}</span>
                      {current && (
                        <button
                          type="button"
                          aria-label={`Attach ${name} to ${currentEntry?.name}`}
                          onClick={() => update(current.id, { sound: name })}
                          className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                        >
                          <Plus className="size-4" />
                        </button>
                      )}
                    </li>
                  ))}
              </ul>
              {tab === "sound" && SOUND_NAMES.length > 0 && (
                <p className="border-t px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                  Drop a sound on a block to play it when anything inside is pressed, or on a flow link to play it on the hand-off.
                </p>
              )}
            </aside>

            <main
              className="min-h-[60svh] overflow-y-auto bg-muted/40 px-4 py-4 sm:px-8"
              onClick={(e) => e.target === e.currentTarget && setSelected(null)}
            >
              {!blocks.length ? (
                <div
                  onDragOver={(e) => accepts(e, BLOCK) && e.preventDefault()}
                  onDrop={(e) => {
                    const data = e.dataTransfer.getData(BLOCK);
                    if (data) drop(0, data);
                  }}
                  className={cn(
                    "flex h-full min-h-[420px] flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-8 text-center transition-colors",
                    dragging === "block" && "border-primary bg-primary/5",
                  )}
                >
                  <p className="text-sm font-medium">Drag a component here to start a page</p>
                  <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                    Stack blocks top to bottom, link two so one flows into the next, and drop sounds on anything you can press.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const hero = newBlock("component:dimension-hero");
                      setBlocks([hero, newBlock("component:gallery-corridor")]);
                      setSelected(hero.id);
                    }}
                    className="h-8 rounded-full border bg-background px-4 text-xs font-medium transition-colors hover:bg-muted"
                  >
                    Try the hero flowing into the corridor
                  </button>
                </div>
              ) : (
                <div className="mx-auto max-w-5xl">
                  {blocks.map((block, i) => {
                    const item = entry(block.entry)!;
                    const prev = blocks[i - 1];
                    return (
                      <div key={block.id}>
                        <Gap at={i} dragging={dragging === "block"} onDrop={drop}>
                          {prev && (
                            <div
                              onDragOver={(e) => {
                                if (prev.link !== "flow" || !accepts(e, SOUND)) return;
                                e.preventDefault();
                                setSoundOver(`link:${prev.id}`);
                              }}
                              onDragLeave={() => setSoundOver(null)}
                              onDrop={(e) => dropSound(e, (name) => update(prev.id, { linkSound: name }))}
                              className={cn(
                                "relative z-10 flex items-center gap-1.5 rounded-full border bg-background p-0.5 text-[11px] font-medium transition-shadow",
                                soundOver === `link:${prev.id}` && "ring-2 ring-primary",
                              )}
                            >
                              <button
                                type="button"
                                aria-pressed={prev.link === "flow"}
                                onClick={() => update(prev.id, { link: prev.link === "flow" ? "stack" : "flow" })}
                                className="flex h-6 items-center gap-1 rounded-full px-2.5 text-muted-foreground transition-colors hover:text-foreground aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                              >
                                {prev.link === "flow" ? <Link2 className="size-3" /> : <ArrowDown className="size-3" />}
                                {prev.link === "flow" ? "Flows into" : "Stacked"}
                              </button>
                              {prev.link === "flow" && prev.linkSound && (
                                <SoundChip name={prev.linkSound} onClear={() => update(prev.id, { linkSound: undefined })} />
                              )}
                            </div>
                          )}
                        </Gap>
                        <section
                          aria-label={item.name}
                          onClick={() => setSelected(block.id)}
                          onDragOver={(e) => {
                            if (!accepts(e, SOUND)) return;
                            e.preventDefault();
                            setSoundOver(block.id);
                          }}
                          onDragLeave={(e) => {
                            if (!e.currentTarget.contains(e.relatedTarget as Node)) setSoundOver(null);
                          }}
                          onDrop={(e) => dropSound(e, (name) => update(block.id, { sound: name }))}
                          className={cn(
                            "overflow-hidden rounded-2xl border bg-background transition-shadow",
                            selected === block.id && "ring-2 ring-foreground/70",
                            soundOver === block.id && "ring-2 ring-primary",
                          )}
                        >
                          <header
                            draggable
                            onDragStart={(e) => startDrag(e, BLOCK, JSON.stringify({ move: block.id }), "block")}
                            onDragEnd={() => setDragging(null)}
                            className="flex cursor-grab items-center gap-2 border-b px-3 py-2 active:cursor-grabbing"
                          >
                            <GripVertical className="size-3.5 text-muted-foreground" />
                            <span className="text-sm font-medium">{item.name}</span>
                            <span className="text-[11px] text-muted-foreground capitalize">{item.kind}</span>
                            {block.sound && <SoundChip name={block.sound} onClear={() => update(block.id, { sound: undefined })} />}
                            <div className="ml-auto flex items-center">
                              <button
                                type="button"
                                aria-label={`Move ${item.name} up`}
                                disabled={i === 0}
                                onClick={() => shift(block.id, -1)}
                                className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                              >
                                <ArrowUp className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Move ${item.name} down`}
                                disabled={i === blocks.length - 1}
                                onClick={() => shift(block.id, 1)}
                                className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                              >
                                <ArrowDown className="size-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label={`Remove ${item.name}`}
                                onClick={() => remove(block.id)}
                                className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                          </header>
                          <BlockBody block={block} stage={false} onDone={() => {}} />
                        </section>
                      </div>
                    );
                  })}
                  <Gap at={blocks.length} dragging={dragging === "block"} onDrop={drop} />
                </div>
              )}
            </main>

            <aside className="border-t p-4 lg:overflow-y-auto lg:border-t-0 lg:border-l">
              {!current || !currentEntry ? (
                <p className="text-xs leading-relaxed text-muted-foreground">Select a block to edit it.</p>
              ) : (
                <div className="flex flex-col gap-5">
                  <div>
                    <p className="text-sm font-semibold">{currentEntry.name}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{currentEntry.description}</p>
                    <Link
                      href={currentEntry.href}
                      className="mt-2 inline-block text-xs underline decoration-foreground/25 underline-offset-4 hover:decoration-foreground"
                    >
                      Open the docs
                    </Link>
                  </div>

                  {currentEntry.fields.map((field) => (
                    <label key={field.name} className="flex flex-col gap-1.5 text-xs font-medium">
                      {field.label}
                      <input
                        value={current.fields[field.name] ?? ""}
                        placeholder={field.placeholder}
                        onChange={(e) => update(current.id, { fields: { ...current.fields, [field.name]: e.target.value } })}
                        className="h-8 rounded-lg border bg-transparent px-3 text-sm font-normal outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    </label>
                  ))}

                  {SOUND_NAMES.length > 0 && (
                    <label className="flex flex-col gap-1.5 text-xs font-medium">
                      Sound on press
                      <select
                        value={current.sound ?? ""}
                        onChange={(e) => {
                          play(e.target.value);
                          update(current.id, { sound: e.target.value || undefined });
                        }}
                        className="h-8 rounded-lg border bg-background px-2 text-sm font-normal"
                      >
                        <option value="">None</option>
                        {SOUND_NAMES.map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                  )}

                  {currentIndex < blocks.length - 1 && (
                    <div className="flex flex-col gap-1.5 text-xs font-medium">
                      Into the next block
                      <div className="flex gap-1 rounded-lg bg-muted p-0.5">
                        {(["stack", "flow"] as const).map((link) => (
                          <button
                            key={link}
                            type="button"
                            aria-pressed={current.link === link}
                            onClick={() => update(current.id, { link })}
                            className="h-7 flex-1 rounded-md text-xs font-medium text-muted-foreground aria-pressed:bg-background aria-pressed:text-foreground"
                          >
                            {link === "stack" ? "Stack below" : "Flow into it"}
                          </button>
                        ))}
                      </div>
                      <p className="font-normal leading-relaxed text-muted-foreground">
                        {current.link === "stack"
                          ? "The next block sits under this one, like the next section of a page."
                          : currentEntry.finishes
                            ? "The next block takes over the screen when this one finishes, or from the Next button."
                            : "The next block takes over the screen from the Next button in the preview."}
                      </p>
                    </div>
                  )}

                  {current.link === "flow" && currentIndex < blocks.length - 1 && SOUND_NAMES.length > 0 && (
                    <label className="flex flex-col gap-1.5 text-xs font-medium">
                      Sound on hand-off
                      <select
                        value={current.linkSound ?? ""}
                        onChange={(e) => {
                          play(e.target.value);
                          update(current.id, { linkSound: e.target.value || undefined });
                        }}
                        className="h-8 rounded-lg border bg-background px-2 text-sm font-normal"
                      >
                        <option value="">None</option>
                        {SOUND_NAMES.map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
              )}
            </aside>
          </div>
        </div>
      )}
    </>
  );
}
