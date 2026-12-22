import { SOUND_NAMES } from "@/components/studio/sound";
import { theme } from "@/components/studio/theme";
import { TEXT_STYLES, type TextStyle } from "@/components/ui/pixel/text";
import { backgrounds } from "@/lib/backgrounds";
import { components, installCommand } from "@/lib/components";
import { DEMO_HERO, DEMO_MOVIES, DEMO_WORK } from "@/lib/demo-content";
import { ALIGN, CANVAS_HEIGHT, frameClass, frameSize, frameStyle, GAPS, JUSTIFY, lines, paragraphClass, parts, PADDING, SCREEN, sitting, TEXT_SIZES, dayEvents } from "@/lib/design/classes";
import { ICONS } from "@/lib/design/icons";
import { charts } from "@/lib/charts";
import { actionOf, BACK, type Interaction } from "@/lib/design/interaction";
import { runs } from "@/lib/design/markup";
import { find, resolved, slotLayout, walk, type Node } from "@/lib/design/node";
import { atSize, type Size } from "@/lib/design/responsive";
import { definition, isPart, type Value } from "@/lib/design/registry";
import { primitives } from "@/lib/primitives";
import { cn } from "@/lib/utils";

// kind to the name it is exported under; each file is components/ui/<kind>
const IMPORTS: Record<string, string> = {
  "ascii-butterflies": "AsciiButterflies",
  "ascii-jellyfish": "AsciiJellyfish",
  avatar: "Avatar",
  badge: "Badge",
  button: "Button",
  caption: "Caption",
  card: "Card",
  checkbox: "Checkbox",
  "comic-glitch-text": "ComicGlitchText",
  "ledger-terrain": "LedgerTerrain",
  "dither-tide": "DitherTide",
  "braille-hills": "BrailleHills",
  "film-grain": "FilmGrain",
  "rising-glow": "RisingGlow",
  disclosure: "Disclosure",
  "file-card": "FileCard",
  "icon-tile": "IconTile",
  "list-item": "ListItem",
  "month-calendar": "MonthCalendar",
  "nav-item": "NavItem",
  "search-field": "SearchField",
  "segmented-bar": "SegmentedBar",
  "dimension-hero": "DimensionHero",
  dialog: "Dialog",
  "dropdown-menu": "DropdownMenu",
  "gallery-corridor": "GalleryCorridor",
  input: "Input",
  "mail-sent": "MailSent",
  "empty-mailbox": "EmptyMailbox",
  "empty-calendar": "EmptyCalendar",
  packer: "Packer",
  carrier: "Carrier",
  "metal-button": "MetalButton",
  "otp-input": "OtpInput",
  "passkey-button": "PasskeyButton",
  popover: "Popover",
  "poster-sphere": "PosterSphere",
  progress: "Progress",
  "provider-button": "ProviderButton",
  "radio-group": "RadioGroup",
  "resend-timer": "ResendTimer",
  select: "Select",
  separator: "Separator",
  slider: "Slider",
  switch: "Switch",
  tabs: "Tabs",
  textarea: "Textarea",
  "theme-toggle": "ThemeToggle",
  tooltip: "Tooltip",
};

const DOCS = [...components, ...primitives, ...backgrounds, ...charts];
const isProKind = (kind: string) => !!DOCS.find((d) => d.registry === kind)?.pro;

const pagesOf = (root: Node) => root.slots.pages ?? [];

// what in this site is pro: sounds, and any part marked pro in the docs
export function proParts(root: Node): string[] {
  const found = new Set<string>();
  for (const page of pagesOf(root))
    walk(page, (node) => {
      if (Object.values(node.sounds).some(Boolean)) found.add("sound");
      if (isProKind(node.kind)) found.add(node.kind);
    });
  return [...found];
}

// every value a design holds is untrusted: text only ever leaves as a quoted literal, numbers only as finite numbers
const q = (v: unknown) => JSON.stringify(v);
const s = (v: Value | undefined) => String(v ?? "");
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : Number.isFinite(Number(v)) ? Number(v) : 0);
const pct = (n: number) => `${+(Math.min(1, Math.max(0, num(n))) * 100).toFixed(2)}%`;

// a node's props with every choice held to its options and every range to its bounds
function clean(node: Node): Record<string, Value> {
  const props = resolved(node);
  for (const p of definition(node.kind)?.props ?? []) {
    const v = props[p.name];
    if (p.kind === "choice" && !p.options.includes(s(v))) props[p.name] = p.default;
    if (p.kind === "range") props[p.name] = Math.min(p.max, Math.max(p.min, num(v)));
    if (p.kind === "toggle") props[p.name] = v === true;
    if (p.kind === "text-style" && !(s(v) in TEXT_STYLES)) props[p.name] = p.default;
  }
  return props;
}

type Attr = string | false | undefined;
const attr = (name: string, value: unknown): Attr => value !== undefined && value !== "" && `${name}={${q(value)}}`;

const el = (tag: string, attrs: Attr[], children?: string) => {
  const open = [tag, ...attrs.filter(Boolean)].join(" ");
  return children ? `<${open}>\n${children}\n</${tag}>` : `<${open} />`;
};

const text = (v: string) => `{${q(v)}}`;

// the same cut-offs the studio designs at: phone under 600px, tablet under 1100px
const AT: Record<Exclude<Size, "desktop">, string> = { tablet: "min-[600px]:max-[1100px]:", phone: "max-[600px]:" };

// null when the site uses pro parts and the person copying it has not bought pro
export function exportCode(root: Node, pro = false): string | null {
  if (!pro && proParts(root).length) return null;
  const pages = pagesOf(root);
  const used = new Set<string>();
  const named = new Set<string>();
  const icons = new Set<string>();
  // an icon prop as the element it draws, noting the import it needs
  const glyph = (v: Value | undefined) => {
    const name = s(v);
    if (!Object.hasOwn(ICONS, name)) return "";
    icons.add(`${name}Icon`);
    return `<${name}Icon />`;
  };
  const slotted = (name: string, v: Value | undefined): Attr => {
    const icon = glyph(v);
    return !!icon && `${name}={${icon}}`;
  };
  const needs = new Set<"go" | "back" | "overlay" | "visible" | "show" | "toggle" | "shake" | "scroll" | "sound">();

  // the design's own ids never reach the code; pages and targeted parts get fresh ones
  const ref = new Map<string, string>(pages.map((p, i) => [p.id, `page${i + 1}`]));
  const refOf = (id: string) => {
    if (!ref.has(id)) ref.set(id, `n${ref.size - pages.length + 1}`);
    return ref.get(id)!;
  };
  // parts an interaction finds on the page, and the ones it shows or hides
  const targets = new Set<string>();
  const switched = new Set<string>();
  for (const page of pages)
    walk(page, (node) => {
      for (const link of node.links) {
        const action = actionOf(link);
        if (action === "navigate" || action === "overlay" || action === "close" || !find(root, link.to)) continue;
        targets.add(link.to);
        if (action === "show" || action === "hide" || action === "toggle") switched.add(link.to);
      }
    });

  const statement = (link: Interaction): string | undefined => {
    const action = actionOf(link);
    const isPage = pages.some((p) => p.id === link.to);
    let call: string | undefined;
    if (action === "navigate") {
      if (link.to === BACK) call = (needs.add("back"), "back()");
      else if (isPage) call = (needs.add("go"), `go(${q(refOf(link.to))})`);
    } else if (action === "overlay") {
      if (isPage) call = (needs.add("overlay"), `setOverlay(${q(refOf(link.to))})`);
    } else if (action === "close") call = (needs.add("overlay"), "setOverlay(null)");
    else if (targets.has(link.to)) {
      const id = q(refOf(link.to));
      if (action === "show" || action === "hide") call = (needs.add("show"), `show(${id}, ${action === "show"})`);
      else call = (needs.add(action), `${action}(${id})`);
    }
    if (!call) return;
    const delay = Math.round(num(link.delay));
    return delay > 0 ? `window.setTimeout(() => ${call}, ${delay});` : `${call};`;
  };

  const sound = (node: Node, event: string) => {
    const name = node.sounds[event];
    return SOUND_NAMES.includes(name) ? (needs.add("sound"), `playSound(SOUNDS[${q(name)}]);`) : undefined;
  };

  const does = (node: Node, event: string) =>
    [sound(node, event), ...node.links.filter((l) => l.trigger === event).map(statement)].filter(Boolean).join(" ");

  // one callback that is handed the event's name
  const feedback = (node: Node, prop = "onFeedback"): Attr => {
    const events = new Set([...node.links.map((l) => l.trigger), ...Object.keys(node.sounds)].filter((e) => e !== "tap" && e !== "after-delay"));
    const branches = [...events].flatMap((event) => {
      const body = does(node, event);
      return body ? [`if (event === ${q(event)}) { ${body} }`] : [];
    });
    return branches.length > 0 && `${prop}={(event) => { ${branches.join(" ")} }}`;
  };

  const callback = (node: Node, prop: string, event: string): Attr => {
    const body = does(node, event);
    return !!body && `${prop}={() => { ${body} }}`;
  };

  const need = (kind: string, ...extra: string[]) => {
    used.add(kind);
    for (const name of [IMPORTS[kind], ...extra]) named.add(`${kind}:${name}`);
    return IMPORTS[kind];
  };

  const slot = (node: Node, name: string): string => {
    const free = slotLayout(node, name) === "free";
    return (node.slots[name] ?? []).map((c) => view(c, free)).join("\n");
  };

  const backdrop = (node: Node) => {
    const inner = slot(node, "background");
    return inner && el("div", ['className="absolute inset-0 -z-10 overflow-hidden"'], inner);
  };

  const trigger = (variant: string, label: string) => `trigger={${el(need("button"), [attr("variant", variant)], text(label))}}`;

  const font = (v: Value) => `style={${q(TEXT_STYLES[s(v) as TextStyle] ?? TEXT_STYLES.sans)}}`;

  const body = (node: Node): string => {
    const p = clean(node);
    switch (node.kind) {
      case "page":
        return el(
          "div",
          ['className="@container relative isolate min-h-[var(--screen)]"'],
          [
            backdrop(node),
            slot(node, "blocks"),
            slot(node, "items") && el("div", ['className="pointer-events-none absolute inset-0 z-10 *:pointer-events-auto"'], slot(node, "items")),
          ]
            .filter(Boolean)
            .join("\n"),
        );
      case "section":
        return el(
          "section",
          [
            attr(
              "className",
              p.layout === "free"
                ? "relative isolate h-[calc(var(--screen)*0.75)] w-full"
                : cn("relative isolate flex flex-col", GAPS.md, ALIGN[s(p.align)], PADDING[s(p.padding)]),
            ),
          ],
          [backdrop(node), slot(node, "content")].filter(Boolean).join("\n"),
        );
      case "canvas":
        return el(
          "div",
          [attr("className", cn("relative isolate w-full", CANVAS_HEIGHT[s(p.height)] ?? SCREEN))],
          [backdrop(node), slot(node, "items")].filter(Boolean).join("\n"),
        );
      case "ledger-terrain":
      case "braille-hills":
        return el(need(node.kind), [ attr("speed", p.speed), attr("scale", p.scale), 'className="absolute inset-0"']);
      case "dither-tide":
        return el(need("dither-tide"), [
          attr("matrix", Number(p.matrix)),
          attr("density", p.density),
          attr("speed", p.speed),
          'className="absolute inset-0"',
        ]);
      case "film-grain":
        return el(need("film-grain"), [ attr("tint", p.tint), attr("opacity", p.opacity)]);
      case "rising-glow":
        return el(need("rising-glow"), [
          attr("shape", p.shape),
          attr("lines", lines(p.lines)),
          // always written, since an empty emphasis means no headline rather than the default one
          `emphasis={${q(s(p.emphasis))}}`,
          attr("interactive", p.interactive === true),
          'className="absolute inset-0"',
        ]);
      case "frame":
        return el(
          "div",
          [attr("className", cn("relative isolate", frameClass(p))), `style={${q(frameStyle(p))}}`],
          [backdrop(node), slot(node, "items")].filter(Boolean).join("\n"),
        );
      case "paragraph":
        return el(
          "div",
          [attr("className", paragraphClass(p))],
          lines(p.content)
            .map((line) =>
              el(
                "p",
                [],
                runs(line)
                  .map((run) =>
                    run.as === "link"
                      ? el("span", ['className="text-brand underline"'], text(run.text))
                      : run.as === "bold"
                        ? el("strong", [], text(run.text))
                        : text(run.text),
                  )
                  .join("\n"),
              ),
            )
            .join("\n"),
        );
      case "nav-item":
        return el(
          need("nav-item"),
          [slotted("icon", p.icon), attr("trailing", s(p.trailing)), p.active === true && "active", attr("tone", p.tone), feedback(node)],
          text(s(p.label)),
        );
      case "disclosure": {
        const action = glyph(p.action);
        return el(
          need("disclosure"),
          [
            `title={${q(s(p.title))}}`,
            slotted("icon", p.icon),
            !!action && `action={<${need("icon-tile")} label={${q(`Add to ${s(p.title)}`)}} tone="plain">${action}</IconTile>}`,
            `defaultOpen={${p.open === true}}`,
            feedback(node),
          ],
          slot(node, "items"),
        );
      }
      case "list-item":
        return el(need("list-item"), [
          attr("name", s(p.name) || "?"),
          attr("subtitle", s(p.subtitle)),
          attr("preview", s(p.preview)),
          attr("hint", s(p.hint)),
          attr("meta", s(p.meta)),
          lines(p.chips).length > 0 && attr("chips", lines(p.chips)),
          slotted("trailing", p.trailing),
          p.verified === true && "verified",
          p.pinned === true && "pinned",
          p.selected === true && "selected",
          feedback(node),
        ]);
      case "file-card":
        return el(need("file-card"), [`name={${q(s(p.name))}}`, attr("size", s(p.size)), feedback(node)]);
      case "search-field":
        return el(need("search-field"), [attr("placeholder", s(p.placeholder)), attr("shortcut", s(p.shortcut)), feedback(node)]);
      case "icon-tile":
        return el(
          need("icon-tile"),
          [`label={${q(s(p.label) || "Button")}}`, attr("tone", p.tone), attr("size", p.size), feedback(node)],
          glyph(p.icon),
        );
      case "month-calendar":
        return el(need("month-calendar"), [
          `year={${num(p.year)}}`,
          `month={${num(p.month)}}`,
          num(p.today) > 0 && `today={${num(p.today)}}`,
          attr("events", dayEvents(p.events)),
          feedback(node),
        ]);
      case "segmented-bar":
        return el(need("segmented-bar"), [`label={${q(s(p.label))}}`, attr("data", parts(p.parts)), `legend={${p.legend === true}}`]);
      case "group":
        return p.layout === "free"
          ? el("div", ['className="relative"', `style={${q({ width: num(p.w) || 360, height: num(p.h) || 240 })}}`], slot(node, "items"))
          : el(
              "div",
              [
                attr(
                  "className",
                  cn(
                    "flex",
                    p.layout === "row" ? cn("flex-wrap items-center", JUSTIFY[s(p.align)]) : cn("flex-col", ALIGN[s(p.align)]),
                    GAPS[s(p.gap)],
                  ),
                ),
              ],
              slot(node, "items"),
            );
      case "stack":
        return el("div", [attr("className", cn("flex flex-col", GAPS[s(p.gap)], ALIGN[s(p.align)]))], slot(node, "items"));
      case "row":
        return el("div", [attr("className", cn("flex flex-wrap items-center", GAPS[s(p.gap)], JUSTIFY[s(p.justify)]))], slot(node, "items"));
      case "text": {
        const size = TEXT_SIZES[s(p.size)] ?? TEXT_SIZES.md;
        const content = text(s(p.content) || " ");
        return p.effect === "glitch"
          ? el(need("comic-glitch-text"), [font(p.style), attr("className", cn(size, "whitespace-nowrap"))], content)
          : el("p", [font(p.style), attr("className", cn("text-balance", size))], content);
      }
      case "caption": {
        const parts = runs(s(p.content)).map((run) => {
          if (run.as === "link") {
            need("caption", "CaptionLink");
            return el("CaptionLink", ['href="#"'], text(run.text));
          }
          return run.as === "bold" ? el("strong", [], text(run.text)) : text(run.text);
        });
        return el(need("caption"), [attr("size", p.size), feedback(node), 'className="max-w-72"'], parts.join("\n") || text(""));
      }
      case "button":
        return el(
          need("button"),
          [
            attr("variant", p.variant),
            attr("size", p.size),
            attr("status", p.status),
            p.block === true && "block",
            p.size === "icon" && attr("aria-label", s(p.label)),
            feedback(node),
          ],
          p.size === "icon" ? glyph(p.icon) || text("+") : [glyph(p.icon), text(s(p.label))].filter(Boolean).join("\n"),
        );
      case "metal-button":
        return el(
          need("metal-button"),
          [attr("preset", p.preset)],
          el(
            "button",
            ['type="button"', callback(node, "onClick", "press"), 'className="cursor-pointer rounded-full bg-black px-6 py-3 text-sm font-semibold text-white"'],
            text(s(p.label)),
          ),
        );
      case "passkey-button":
        return el(need("passkey-button"), [
          s(p.label) && `labels={${q({ idle: s(p.label) })}}`,
          attr("variant", p.variant),
          attr("size", p.size),
          // stands in for the real passkey check
          p.outcome === "fails"
            ? 'onVerify={() => new Promise((_, reject) => setTimeout(() => reject(new Error("No passkey found on this device.")), 1600))}'
            : "onVerify={() => new Promise((resolve) => setTimeout(resolve, 1800))}",
          feedback(node, "onStatusChange"),
          "resetAfter={2400}",
        ]);
      case "provider-button":
        return el(need("provider-button"), [attr("provider", p.provider), feedback(node)], s(p.label) && text(s(p.label)));
      case "resend-timer":
        return el(need("resend-timer"), [attr("seconds", p.seconds), attr("label", s(p.label)), feedback(node)]);
      case "switch":
      case "checkbox":
        return el(
          "label",
          ['className="flex items-center gap-2.5 text-sm font-medium whitespace-nowrap"'],
          `${el(need(node.kind), [p.checked === true && "defaultChecked", feedback(node)])}\n${text(s(p.label))}`,
        );
      case "theme-toggle":
        return el(need("theme-toggle"), [feedback(node), 'className="size-11 [&_svg]:size-5"']);
      case "input":
        return el(need("input"), [attr("label", s(p.label)), attr("className", p.block === true ? "w-full" : "w-64"), feedback(node)]);
      case "textarea":
        return el(need("textarea"), [attr("placeholder", s(p.placeholder)), attr("maxLength", p.maxLength), "rows={3}", attr("className", p.block === true ? "w-full" : "w-72"), feedback(node)]);
      case "otp-input": {
        const ok = does(node, "success");
        const bad = does(node, "error");
        return el(need("otp-input"), [
          attr("label", s(p.label)),
          attr("length", p.length),
          // stands in for the real code check
          `onVerify={async (code) => { await new Promise((resolve) => setTimeout(resolve, 1200)); const ok = code === ${q(s(p.code))}; ${
            ok ? `if (ok) { ${ok} } ` : ""
          }${bad ? `if (!ok) { ${bad} } ` : ""}return ok; }}`,
        ]);
      }
      case "select":
        return el(need("select"), [
          attr("options", lines(p.options).map((label, i) => ({ value: `${i}`, label }))),
          attr("placeholder", s(p.placeholder)),
          attr("aria-label", s(p.placeholder) || "Choose"),
          'className="w-56"',
          feedback(node),
        ]);
      case "radio-group": {
        const items = lines(p.options).map((line, i) => {
          const [label, ...rest] = line.split(":");
          return { value: `${i}`, label: label.trim(), description: rest.join(":").trim() || undefined };
        });
        return el(need("radio-group"), [attr("options", items), attr("defaultValue", items[0]?.value), 'className="w-64"', feedback(node)]);
      }
      case "tabs": {
        const items = lines(p.tabs).map(
          (t, i) => `{ value: "${i}", label: ${q(t)}, content: <p className="pt-3 text-sm text-muted-foreground">${text(`${t} goes here.`)}</p> }`,
        );
        return el(need("tabs"), [`items={[${items.join(", ")}]}`, 'defaultValue="0"', 'className="w-80"', feedback(node)]);
      }
      case "slider":
        return el(need("slider"), [attr("defaultValue", p.value), attr("ticks", num(p.ticks) || undefined), 'aria-label="Value"', 'className="w-64"', feedback(node)]);
      case "progress":
        return el(need("progress"), [attr("value", p.value), 'className="w-64"']);
      case "card":
        return el(
          need("card"),
          [
            `spotlight={${p.spotlight === true}}`,
            attr(
              "className",
              cn(
                p.size === "lg" ? "w-96" : "w-80",
                "text-left",
                p.look === "outline" &&
                  "bg-background shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_12px_40px_-16px_rgb(0_0_0/0.18)] dark:shadow-[0_0_0_1px_rgb(255_255_255/0.1)]",
              ),
            ),
          ],
          [
            slot(node, "title"),
            slot(node, "body") && el("div", ['className="flex flex-col gap-3"'], slot(node, "body")),
            slot(node, "actions") && el("div", ['className="flex flex-wrap gap-2"'], slot(node, "actions")),
          ]
            .filter(Boolean)
            .join("\n"),
        );
      case "badge":
        return el(need("badge"), [attr("tone", p.tone), attr("variant", p.variant), attr("size", p.size)], text(s(p.label)));
      case "avatar":
        return el(need("avatar"), [
          attr("name", s(p.name) || "?"),
          attr("size", p.size),
          attr("shape", p.shape),
          p.status !== "none" && attr("status", p.status),
          p.ring === true && "ring",
        ]);
      case "separator":
        return el(need("separator"), [attr("label", s(p.label)), 'className="w-64"']);
      case "mail-sent":
        return el(need("mail-sent"), []);
      case "empty-mailbox":
        return el(need("empty-mailbox"), []);
      case "empty-calendar":
        return el(need("empty-calendar"), []);
      case "packer":
        return el(need("packer"), []);
      case "carrier":
        return el(need("carrier"), []);
      case "tooltip":
        return el(need("tooltip"), [attr("content", s(p.content)), attr("side", p.side), feedback(node)], el(need("button"), ['variant="secondary"'], text(s(p.label))));
      case "popover":
        return el(
          need("popover"),
          [trigger("secondary", s(p.label)), attr("side", p.side), attr("align", p.align), feedback(node)],
          el("p", ['className="w-56 text-sm text-muted-foreground"'], text(s(p.content))),
        );
      case "dialog":
        return el(need("dialog"), [trigger("destructive", s(p.label)), `title={${q(s(p.title))}}`, attr("description", s(p.description)), feedback(node)]);
      case "dropdown-menu":
        return el(need("dropdown-menu"), [
          trigger("secondary", s(p.label)),
          attr(
            "items",
            lines(p.items).map((l) => (l === "---" ? "separator" : l.startsWith("!") ? { label: l.slice(1).trim(), destructive: true } : { label: l })),
          ),
          attr("align", p.align),
          feedback(node),
        ]);
      case "dimension-hero":
        return el(need("dimension-hero"), [
          attr("headline", s(p.headline) || DEMO_HERO.headline),
          attr("tagline", s(p.tagline)),
          `headlineStyle={${q(TEXT_STYLES[s(p.headlineStyle) as TextStyle] ?? TEXT_STYLES.sans)}}`,
          `taglineStyle={${q(TEXT_STYLES[s(p.taglineStyle) as TextStyle] ?? TEXT_STYLES.sans)}}`,
          callback(node, "onFlyThrough", "exit"),
          attr("className", cn(SCREEN, "w-full")),
        ]);
      case "gallery-corridor":
        return el(need("gallery-corridor"), [attr("items", DEMO_WORK), attr("className", cn(SCREEN, "w-full"))]);
      case "poster-sphere":
        return el(need("poster-sphere"), [
          attr("movies", DEMO_MOVIES),
          attr("size", p.size),
          attr("smoothness", p.smoothness),
          attr("movement", p.movement),
          attr("className", cn(SCREEN, "w-full")),
        ]);
      case "ascii-jellyfish":
      case "ascii-butterflies":
        return el(need(node.kind), [attr("variant", p.variant), attr("count", p.count), 'className="absolute inset-0"']);
      default:
        // a part studio can render but this file cannot write; the tests catch it before users do
        throw new Error(`no export for "${node.kind}"`);
    }
  };

  // where a node sits and whether it shows, at each screen size; smaller sizes only write what changes
  const layout = (node: Node, free: boolean) => {
    const out: string[] = [];
    const base = atSize(node, "desktop");
    const at = (n: Node) => [
      free && n.place ? `left-[${pct(n.place.x)}] top-[${pct(n.place.y)}]` : "",
      resolved(n).hidden === true ? "invisible" : "visible",
    ];
    const [place, shown] = at(base);
    out.push(place, shown === "invisible" ? shown : "");
    for (const size of ["tablet", "phone"] as const) {
      const [p, v] = at(atSize(node, size));
      if (p !== place) out.push(...p.split(" ").map((c) => AT[size] + c));
      if (v !== shown) out.push(AT[size] + v);
    }
    return out.filter(Boolean).join(" ");
  };

  // each node in the box that places it, the way the board does
  const view = (node: Node, free: boolean): string => {
    const def = definition(node.kind);
    if (!def) return "";
    const inner = body(node);
    const tap = isPart(def.level) ? does(node, "tap") : "";
    const target = targets.has(node.id) && q(refOf(node.id));
    const switches = target && switched.has(node.id);
    if (switches) needs.add("visible");
    const props = clean(node);
    const size = def.kind === "frame" ? frameSize(props) : {};
    const sized = Object.keys(size).length > 0;
    return el(
      "div",
      [
        target && `data-node={${target}}`,
        attr("className", cn(sitting(def, free, props), layout(node, free))),
        // a show, hide or toggle beats what the screen size says
        switches
          ? `style={${sized ? `{ ...${q(size)}, ...visibility(${target}) }` : `visibility(${target})`}}`
          : sized && `style={${q(size)}}`,
        !!tap && `onClick={(event) => { event.stopPropagation(); ${tap} }}`,
      ],
      inner,
    );
  };

  const rendered = pages.map((page) => `${q(refOf(page.id))}: (\n${view(page, false)}\n),`).join("\n");

  const timed = pages.flatMap((page) => {
    const calls = page.links
      .filter((l) => l.trigger === "after-delay")
      .flatMap((l) => {
        const call = statement({ ...l, delay: 0 });
        return call ? [`timers.push(window.setTimeout(() => { ${call} }, ${Math.round(num(l.delay))}));`] : [];
      });
    return calls.length ? [`if (page === ${q(refOf(page.id))}) { ${calls.join(" ")} }`] : [];
  });

  const overlays = needs.has("overlay");
  const stacked = needs.has("go") || needs.has("back");
  const visible = needs.has("visible");
  const look = theme(root);
  const first = q(refOf(pages[0]?.id ?? ""));

  const imports = [
    `import { ${[timed.length && "useEffect", (stacked || overlays || visible) && "useState", "type CSSProperties", "type ReactNode"].filter(Boolean).join(", ")} } from "react";`,
    icons.size && `import { ${[...icons].sort().join(", ")} } from "lucide-react";`,
    needs.has("sound") && 'import { SOUNDS, playSound } from "@/lib/pixel/sound";',
    ...[...used].sort().map((kind) => {
      const names = [...named].filter((n) => n.startsWith(`${kind}:`)).map((n) => n.slice(kind.length + 1));
      return `import { ${names.join(", ")} } from "@/components/ui/pixel/${kind}";`;
    }),
  ];

  const adds = [...used].sort().map((k) => installCommand({ registry: k })!);
  if (needs.has("sound")) adds.push(installCommand({ registry: "sound", pro: true })!);
  const install = adds.length ? `// ${adds[0]}${adds.slice(1).map((c) => ` ${c.split(" ").pop()}`).join("")}` : "";

  const byId = "document.querySelector<HTMLElement>(`[data-node=\"${id}\"]`)";
  const state = [
    stacked ? `const [stack, setStack] = useState([${first}]);\nconst page = stack[stack.length - 1];` : `const page: string = ${first};`,
    overlays && "const [overlay, setOverlay] = useState<string | null>(null);",
    visible && "const [visible, setVisible] = useState<Record<string, boolean>>({});",
    visible && 'const visibility = (id: string): CSSProperties | undefined => (id in visible ? { visibility: visible[id] ? "visible" : "hidden" } : undefined);',
    needs.has("show") && "const show = (id: string, value: boolean) => setVisible((v) => ({ ...v, [id]: value }));",
    needs.has("toggle") &&
      `const toggle = (id: string) => {\nconst el = ${byId};\nconst now = el ? getComputedStyle(el).visibility !== "hidden" : true;\nsetVisible((v) => ({ ...v, [id]: !now }));\n};`,
    needs.has("go") && `const go = (to: string) => {\n${[overlays && "setOverlay(null);", visible && "setVisible({});", "setStack((s) => [...s, to]);"].filter(Boolean).join("\n")}\n};`,
    needs.has("back") &&
      `const back = () => {\n${overlays ? "if (overlay) return setOverlay(null);\n" : ""}${visible ? "setVisible({});\n" : ""}setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));\n};`,
    needs.has("scroll") && `const scroll = (id: string) => ${byId}?.scrollIntoView({ behavior: "smooth" });`,
    needs.has("shake") &&
      `const shake = (id: string) => ${byId}?.animate([0, -8, 8, -6, 6, -3, 0].map((x) => ({ translate: \`\${x}px\` })), { duration: 420, easing: "ease-out" });`,
    timed.length && `useEffect(() => {\nconst timers: number[] = [];\n${timed.join("\n")}\nreturn () => timers.forEach(clearTimeout);\n// eslint-disable-next-line react-hooks/exhaustive-deps -- only a new page restarts its timers\n}, [page]);`,
  ].filter(Boolean);

  const shell = [
    "<div",
    `className=${q(cn(look["data-scheme"] === "dark" && "dark", "min-h-svh bg-background text-foreground"))}`,
    `style={${q({ ...look.style, "--screen": "100svh" })} as CSSProperties}`,
    ">",
    "{pages[page]}",
    ...(overlays
      ? [
          "{overlay && (",
          "<dialog",
          "ref={(el) => {",
          "if (el && !el.open) el.showModal();",
          "}}",
          "onClose={() => setOverlay(null)}",
          "onClick={(event) => event.target === event.currentTarget && setOverlay(null)}",
          'style={{ "--screen": "min(480px, 70svh)" } as CSSProperties}',
          'className="m-auto w-[min(640px,100%)] rounded-3xl bg-background text-foreground backdrop:bg-black/40"',
          ">",
          "{pages[overlay]}",
          "</dialog>",
          ")}",
        ]
      : []),
    "</div>",
  ].join("\n");

  return indent(
    [
      '"use client";',
      "",
      "// made in Pixel UI Studio. pages switch without their transitions, and parts appear without their entrances",
      "// install the parts first:",
      install,
      ...(needs.has("sound") ? ["// sounds are pixel ui pro: add the pro registry and your license key to components.json before installing"] : []),
      "",
      ...imports.filter(Boolean),
      "",
      "export default function Site() {",
      ...state,
      "",
      "const pages: Record<string, ReactNode> = {",
      rendered,
      "};",
      "",
      "return (",
      shell,
      ");",
      "}",
      "",
    ].join("\n"),
  );
}

// indents by the brackets and tags each line opens and closes
function indent(code: string) {
  let depth = 0;
  return code
    .split("\n")
    .map((line) => {
      if (/^([}\])]|<\/|\/>|>$)/.test(line)) depth = Math.max(0, depth - 1);
      const out = line && `${"  ".repeat(depth)}${line}`;
      const opensTag = /^<[A-Za-z]/.test(line) && !/(\/>|<\/[\w.]+>)$/.test(line);
      if (opensTag || /[{([]$/.test(line) || line === ">") depth++;
      return out;
    })
    .join("\n");
}
