import { TEXT_STYLES } from "@/components/ui/text";
import { components } from "@/lib/components";
import { backgrounds } from "@/lib/backgrounds";
import { illustrations } from "@/lib/illustrations";
import { primitives } from "@/lib/primitives";
import { charts } from "@/lib/charts";
import { ICON_NAMES } from "@/lib/design/icons";

export type Value = string | number | boolean;

// biggest to smallest; a background sits behind a page or block rather than inside the flow
export const LEVELS = ["template", "page", "block", "primitive", "illustration", "background"] as const;
export type Level = (typeof LEVELS)[number];

// illustrations are their own kind of asset, but sit anywhere a primitive can
export const isPart = (level?: Level) => level === "primitive" || level === "illustration";

export type PropDef =
  | { kind: "choice"; name: string; label: string; options: string[]; default: string }
  | { kind: "text"; name: string; label: string; default: string }
  // one item per line, kept as a single string so every value stays a plain scalar
  | { kind: "list"; name: string; label: string; hint?: string; default: string }
  | { kind: "toggle"; name: string; label: string; default: boolean }
  | { kind: "color"; name: string; label: string; default: string }
  | { kind: "range"; name: string; label: string; min: number; max: number; step: number; default: number }
  // a reference to a shared text style, so a new style shows up in every slot at once
  | { kind: "text-style"; name: string; label: string; default: string };

// kept in the data and set by starters, but not offered in the inspector
// text styles and sizes are fixed for now; drop hidden() on a prop to offer it again
const hidden = (p: PropDef) => ({ ...p, hidden: true });
export const editable = (p: PropDef) => !(p as { hidden?: boolean }).hidden;

// "level:block", "family:button" or a kind id
export type Selector = `level:${Level}` | `family:${string}` | (string & {});

export type SlotDef = {
  name: string;
  label: string;
  accepts: Selector[];
  max?: number;
  // free slots place children by x and y; the rest flow
  layout: "stack" | "row" | "free" | "single";
  // a flowing slot that turns free while its node has this prop value
  freeWhen?: { prop: string; value: string };
  // storage that is never rendered, offered or dropped into
  internal?: true;
};

export type Definition = {
  kind: string;
  level: Level;
  family?: string;
  category: string;
  name: string;
  description: string;
  href?: string;
  props: PropDef[];
  // the moments a sound or an interaction can hang off
  events: string[];
  slots: SlotDef[];
  // blocks this one can fly straight into, camera and all
  flyInto?: string[];
  // what a fresh one comes with, so a card arrives with a title and a button instead of empty
  starter?: Record<string, { kind: string; props?: Record<string, Value> }[]>;
  // false keeps a kind readable in saved work without offering it in the library or add menus
  listed?: false;
  // fills the width of whatever stacks it
  stretch?: true;
};

export const TEXT_STYLE_IDS = Object.keys(TEXT_STYLES);

export const TEXT_STYLE_LABELS: Record<string, string> = {
  display: "Display",
  serif: "Serif",
  editorial: "Editorial",
  sans: "Sans",
  rounded: "Rounded",
  mono: "Mono",
  label: "Label",
};

// families in the order a library lists them
export const FAMILIES: Record<string, string> = {
  text: "Text",
  button: "Buttons",
  input: "Inputs",
  toggle: "Toggles",
  choice: "Choices",
  range: "Ranges",
  card: "Cards",
  display: "Display",
  navigation: "Navigation",
  overlay: "Overlays",
  layout: "Layout",
};
export const TEXT_EFFECTS = ["none", "glitch"];

const docs = (href: string) => [...components, ...primitives, ...illustrations, ...backgrounds].find((c) => c.href === href);
const docProp = (href: string, name: string) => docs(href)?.props?.find((p) => p.name === name);
const unquote = (s?: string) => s?.replace(/^"|"$/g, "");

// options and defaults come from the docs so the studio never drifts from the real props
const choice = (href: string, name: string, label: string): PropDef => {
  const prop = docProp(href, name);
  const options = prop?.options ?? [];
  return { kind: "choice", name, label, options, default: unquote(prop?.default) ?? options[0] ?? "" };
};
const pick = (name: string, label: string, options: string[], value = options[0]): PropDef => ({
  kind: "choice",
  name,
  label,
  options,
  default: value,
});
const text = (name: string, label: string, value: string): PropDef => ({ kind: "text", name, label, default: value });
const list = (name: string, label: string, items: string[], hint?: string): PropDef => ({
  kind: "list",
  name,
  label,
  hint,
  default: items.join("\n"),
});
const toggle = (name: string, label: string, value: boolean): PropDef => ({ kind: "toggle", name, label, default: value });
const range = (name: string, label: string, min: number, max: number, value: number, step = 1): PropDef => ({
  kind: "range",
  name,
  label,
  min,
  max,
  step,
  default: value,
});
const color = (name: string, label: string, value: string): PropDef => ({ kind: "color", name, label, default: value });
const textStyle = (name: string, label: string, value: string): PropDef => ({ kind: "text-style", name, label, default: value });
const icon = (value = "none", name = "icon", label = "Icon") => pick(name, label, ICON_NAMES, value);
const fullWidth = toggle("block", "Full width", false);

const feedbackEvents = (href: string) =>
  docProp(href, "onFeedback")
    ?.type.match(/"[^"]+"/g)
    ?.map((s) => s.slice(1, -1)) ?? [];

const about = (href: string) => ({ href, name: docs(href)?.name ?? href, description: docs(href)?.description ?? "" });

// what every block and primitive takes on top of its own props
const COMMON: PropDef[] = [pick("enter", "Entrance", ["none", "fade", "rise", "blur", "pop"]), toggle("hidden", "Starts hidden", false)];

type Base = Omit<Definition, "props" | "events" | "slots"> & Partial<Pick<Definition, "props" | "events" | "slots">>;
const def = (d: Base): Definition => ({
  events: [],
  slots: [],
  ...d,
  props: [...(d.props ?? []), ...(d.level === "block" || isPart(d.level) ? COMMON : [])],
});

const component = (slug: string, level: Level, category: string, family?: string) => ({
  kind: slug,
  level,
  category,
  family,
  ...about(`/components/${slug}`),
});
const primitive = (slug: string, family: string, category: string) => ({
  kind: slug,
  level: "primitive" as const,
  family,
  category,
  ...about(`/primitives/${slug}`),
  events: feedbackEvents(`/primitives/${slug}`),
});

const BACKGROUND: SlotDef = { name: "background", label: "Background", accepts: ["level:background"], max: 1, layout: "single" };

export const DEFINITIONS: Definition[] = [
  def({
    kind: "template",
    level: "template",
    category: "Templates",
    name: "Template",
    description: "A whole website: its pages and the look they share.",
    // the theme every page inherits
    props: [
      text("name", "Name", "Untitled"),
      pick("scheme", "Appearance", ["auto", "light", "dark"]),
      color("accent", "Accent", "#4785ff"),
      range("radius", "Corner radius", 0, 24, 6),
    ],
    slots: [
      { name: "pages", label: "Pages", accepts: ["level:page"], layout: "stack" },
      // the main copy of each saved component; copies on pages point here by id
      { name: "components", label: "Components", accepts: ["level:block", "level:primitive", "level:illustration"], layout: "stack", internal: true },
    ],
  }),
  def({
    kind: "page",
    level: "page",
    category: "Pages",
    name: "Page",
    description: "One page of the site, its blocks stacked top to bottom.",
    props: [text("name", "Name", "Page"), text("path", "Path", "/")],
    // blocks stack down the page, and anything else can sit anywhere on top of it
    slots: [
      BACKGROUND,
      { name: "blocks", label: "Blocks", accepts: ["level:block", "frame"], layout: "stack" },
      { name: "items", label: "On the page", accepts: ["level:primitive", "level:illustration"], layout: "free" },
    ],
  }),

  def({
    ...component("dimension-hero", "block", "Heroes"),
    props: [
      text("headline", "Headline", "Draw outside the frame"),
      hidden(textStyle("headlineStyle", "Headline style", "display")),
      text("tagline", "Tagline", "Every flat page hides a little depth. Scroll to find it."),
      hidden(textStyle("taglineStyle", "Tagline style", "sans")),
    ],
    events: ["exit"],
    flyInto: ["gallery-corridor", "poster-sphere"],
  }),
  def({ ...component("gallery-corridor", "block", "Showcases") }),
  def({
    ...component("poster-sphere", "block", "Showcases"),
    props: [
      choice("/components/poster-sphere", "size", "Size"),
      choice("/components/poster-sphere", "smoothness", "Smoothness"),
      choice("/components/poster-sphere", "movement", "Movement"),
    ],
  }),
  def({
    kind: "section",
    level: "block",
    listed: false,
    category: "Layout",
    name: "Section",
    description: "A block you fill yourself. Its content stacks and reflows, or goes free to sit anywhere.",
    props: [
      pick("layout", "Layout", ["stack", "free"]),
      pick("align", "Align", ["center", "start", "end"]),
      pick("padding", "Padding", ["md", "lg", "sm"]),
    ],
    slots: [
      BACKGROUND,
      { name: "content", label: "Content", accepts: ["level:primitive", "level:illustration"], layout: "stack", freeWhen: { prop: "layout", value: "free" } },
    ],
    starter: {
      content: [
        { kind: "text", props: { content: "Build something people love", style: "serif", size: "lg" } },
        { kind: "text", props: { content: "Every part of this block is yours to change.", style: "sans", size: "sm" } },
        { kind: "row" },
      ],
    },
  }),
  def({
    kind: "canvas",
    level: "block",
    listed: false,
    category: "Layout",
    name: "Free Canvas",
    description: "A full screen block where anything can be dropped anywhere, for quick prototypes.",
    props: [pick("height", "Height", ["screen", "tall", "half"])],
    slots: [BACKGROUND, { name: "items", label: "Items", accepts: ["level:primitive", "level:illustration"], layout: "free" }],
  }),

  def({
    ...component("ascii-jellyfish", "background", "Ambient"),
    ...about("/backgrounds/ascii-jellyfish"),
    props: [choice("/backgrounds/ascii-jellyfish", "variant", "Style"), range("count", "Jellyfish", 1, 6, 4)],
  }),
  def({
    ...component("ledger-terrain", "background", "Ambient"),
    ...about("/backgrounds/ledger-terrain"),
    props: [range("speed", "Speed", 0, 4, 0.9, 0.1), range("scale", "Terrain scale", 0.03, 0.4, 0.13, 0.01)],
  }),
  def({
    ...component("dither-tide", "background", "Ambient"),
    ...about("/backgrounds/dither-tide"),
    props: [
      choice("/backgrounds/dither-tide", "matrix", "Dither matrix"),
      range("density", "Density", 0, 1, 0.74, 0.01),
      range("speed", "Speed", 0, 6, 1, 0.1),
    ],
  }),
  def({
    ...component("braille-hills", "background", "Ambient"),
    ...about("/backgrounds/braille-hills"),
    props: [range("speed", "Speed", 0, 4, 1, 0.1), range("scale", "Terrain scale", 0.01, 0.2, 0.06, 0.005)],
  }),
  def({
    ...component("film-grain", "background", "Ambient"),
    ...about("/backgrounds/film-grain"),
    props: [choice("/backgrounds/film-grain", "tint", "Tint"), range("opacity", "Opacity", 0, 1, 0.2, 0.01)],
  }),
  def({
    ...component("rising-glow", "background", "Ambient"),
    ...about("/backgrounds/rising-glow"),
    props: [
      choice("/backgrounds/rising-glow", "shape", "Shape"),
      list("lines", "Lines", ["We build the", "small details"]),
      text("emphasis", "Emphasis", "that matter"),
      toggle("interactive", "Wheel and drag", false),
    ],
  }),
  def({
    ...component("ascii-butterflies", "background", "Ambient"),
    ...about("/backgrounds/ascii-butterflies"),
    props: [choice("/backgrounds/ascii-butterflies", "variant", "Style"), range("count", "Butterflies", 1, 5, 3)],
  }),

  def({
    kind: "text",
    level: "primitive",
    family: "text",
    category: "Text",
    name: "Text",
    description: "Any words on the page, in any text style, with an optional effect.",
    props: [
      text("content", "Text", "Pixel perfect"),
      hidden(textStyle("style", "Style", "display")),
      hidden(pick("size", "Size", ["xl", "lg", "md", "sm"])),
      pick("effect", "Effect", TEXT_EFFECTS),
    ],
    events: [],
  }),
  def({
    ...primitive("caption", "text", "Text"),
    // [words] become links and **words** bold, so one line of text can carry both
    props: [text("content", "Text", "By continuing, you agree to the [Terms] and [Privacy Policy]."), hidden(pick("size", "Size", ["sm", "xs"]))],
  }),

  def({
    ...primitive("button", "button", "Buttons"),
    props: [
      text("label", "Label", "Get started"),
      choice("/primitives/button", "variant", "Variant"),
      choice("/primitives/button", "size", "Size"),
      choice("/primitives/button", "status", "Status"),
      icon(),
      fullWidth,
    ],
  }),
  def({
    ...component("metal-button", "primitive", "Buttons", "button"),
    props: [text("label", "Label", "Upgrade to Pro"), pick("preset", "Metal", ["chromatic", "silver", "gold"])],
    events: ["press"],
  }),
  def({
    ...component("passkey-button", "primitive", "Buttons", "button"),
    props: [
      text("label", "Label", "Sign in with passkey"),
      pick("variant", "Variant", ["surface", "primary", "outline"]),
      pick("size", "Size", ["default", "lg"]),
      pick("outcome", "Outcome", ["verifies", "fails"]),
    ],
    events: ["scanning", "verified", "error"],
  }),
  def({
    ...primitive("provider-button", "button", "Buttons"),
    props: [choice("/primitives/provider-button", "provider", "Provider"), text("label", "Label", "")],
  }),
  def({
    ...primitive("resend-timer", "button", "Buttons"),
    props: [range("seconds", "Seconds", 5, 120, 30, 5), text("label", "Label", "Resend")],
  }),

  def({
    ...primitive("switch", "toggle", "Toggles"),
    props: [text("label", "Label", "Notifications"), toggle("checked", "On", true)],
  }),
  def({
    ...primitive("checkbox", "toggle", "Toggles"),
    props: [text("label", "Label", "Remember me"), toggle("checked", "Checked", false)],
  }),
  def({
    ...component("theme-toggle", "primitive", "Toggles", "toggle"),
    events: ["toggle"],
  }),

  def({ ...primitive("input", "input", "Inputs"), props: [text("label", "Label", "Email"), fullWidth] }),
  def({
    ...primitive("textarea", "input", "Inputs"),
    props: [text("placeholder", "Placeholder", "Write a message"), range("maxLength", "Max length", 20, 280, 140, 20), fullWidth],
  }),
  def({
    ...component("otp-input", "primitive", "Inputs", "input"),
    props: [
      text("label", "Label", "Enter code"),
      range("length", "Digits", 4, 8, 6),
      // what counts as right is the designer's call, so success and error are theirs to wire
      text("code", "Correct code", "123456"),
    ],
    events: ["success", "error"],
  }),

  def({
    ...primitive("select", "choice", "Choices"),
    props: [text("placeholder", "Placeholder", "Pick a fruit"), list("options", "Options", ["Apple", "Banana", "Cherry", "Mango"])],
  }),
  def({
    ...primitive("radio-group", "choice", "Choices"),
    props: [
      list(
        "options",
        "Options",
        ["Starter: For side projects.", "Pro: For growing teams.", "Team: For the whole company."],
        "Label: description",
      ),
    ],
  }),
  def({ ...primitive("tabs", "choice", "Choices"), props: [list("tabs", "Tabs", ["Overview", "Activity", "Settings"])] }),

  def({
    ...primitive("slider", "range", "Ranges"),
    props: [range("value", "Value", 0, 100, 40), range("ticks", "Ticks", 0, 10, 0)],
  }),
  def({ ...primitive("progress", "range", "Ranges"), props: [range("value", "Value", 0, 100, 60)] }),

  def({
    ...primitive("card", "card", "Cards"),
    props: [pick("look", "Look", ["filled", "outline"]), pick("size", "Width", ["md", "lg"]), toggle("spotlight", "Spotlight", true)],
    slots: [
      { name: "title", label: "Title", accepts: ["text"], max: 1, layout: "single" },
      { name: "body", label: "Body", accepts: ["level:primitive", "level:illustration"], layout: "stack" },
      { name: "actions", label: "Actions", accepts: ["family:button"], max: 2, layout: "row" },
    ],
    starter: {
      title: [{ kind: "text", props: { content: "Pro plan", style: "sans", size: "md" } }],
      body: [{ kind: "text", props: { content: "Everything in Starter, and sounds on every part.", style: "sans", size: "sm" } }],
      actions: [{ kind: "button", props: { label: "Upgrade" } }],
    },
  }),
  def({
    ...primitive("badge", "display", "Display"),
    props: [
      text("label", "Label", "New"),
      choice("/primitives/badge", "tone", "Tone"),
      choice("/primitives/badge", "variant", "Variant"),
      choice("/primitives/badge", "size", "Size"),
    ],
  }),
  def({
    ...primitive("avatar", "display", "Display"),
    props: [
      text("name", "Name", "Ada Lovelace"),
      choice("/primitives/avatar", "size", "Size"),
      choice("/primitives/avatar", "shape", "Shape"),
      pick("status", "Status", ["none", ...(docProp("/primitives/avatar", "status")?.options ?? [])]),
      toggle("ring", "Ring", false),
    ],
  }),
  def({ ...primitive("separator", "display", "Display"), props: [text("label", "Label", "")] }),
  def({ ...primitive("mail-sent", "", "Illustrations"), ...about("/illustrations/mail-sent"), level: "illustration", family: undefined }),
  def({ ...primitive("empty-mailbox", "", "Illustrations"), ...about("/illustrations/empty-mailbox"), level: "illustration", family: undefined }),
  def({ ...primitive("empty-calendar", "", "Illustrations"), ...about("/illustrations/empty-calendar"), level: "illustration", family: undefined }),
  def({ ...primitive("packer", "", "Illustrations"), ...about("/illustrations/packer"), level: "illustration", family: undefined }),
  def({ ...primitive("carrier", "", "Illustrations"), ...about("/illustrations/carrier"), level: "illustration", family: undefined }),

  def({
    ...primitive("tooltip", "overlay", "Overlays"),
    props: [
      text("content", "Content", "Copied to clipboard"),
      text("label", "Trigger", "Hover me"),
      choice("/primitives/tooltip", "side", "Side"),
    ],
  }),
  def({
    ...primitive("popover", "overlay", "Overlays"),
    props: [
      text("label", "Trigger", "Share"),
      text("content", "Content", "Anyone with the link can view this page."),
      choice("/primitives/popover", "side", "Side"),
      choice("/primitives/popover", "align", "Align"),
    ],
  }),
  def({
    ...primitive("dialog", "overlay", "Overlays"),
    props: [
      text("label", "Trigger", "Delete project"),
      text("title", "Title", "Delete this project?"),
      text("description", "Description", "This cannot be undone."),
    ],
  }),
  def({
    ...primitive("dropdown-menu", "overlay", "Overlays"),
    props: [
      text("label", "Trigger", "Options"),
      list("items", "Items", ["Edit", "Duplicate", "---", "!Delete"], "--- adds a divider, a leading ! marks it as dangerous"),
      choice("/primitives/dropdown-menu", "align", "Align"),
    ],
  }),

  def({
    ...primitive("icon-tile", "button", "Buttons"),
    props: [
      text("label", "Label", "Mail"),
      icon("Mail"),
      choice("/primitives/icon-tile", "tone", "Tone"),
      choice("/primitives/icon-tile", "size", "Size"),
    ],
  }),
  def({
    ...primitive("search-field", "input", "Inputs"),
    stretch: true,
    props: [text("placeholder", "Placeholder", "Search"), text("shortcut", "Shortcut hint", "")],
  }),
  def({
    ...primitive("nav-item", "navigation", "Navigation"),
    stretch: true,
    props: [
      text("label", "Label", "Inbox"),
      icon("Inbox"),
      text("trailing", "Note", ""),
      toggle("active", "Active", false),
      choice("/primitives/nav-item", "tone", "Tone"),
    ],
  }),
  def({
    ...primitive("disclosure", "navigation", "Navigation"),
    stretch: true,
    props: [text("title", "Title", "Folders"), icon(), icon("none", "action", "Action"), toggle("open", "Starts open", true)],
    slots: [{ name: "items", label: "Items", accepts: ["level:primitive", "level:illustration"], layout: "stack" }],
    starter: { items: [{ kind: "nav-item", props: { label: "Design", icon: "Shapes" } }] },
  }),
  def({
    ...primitive("list-item", "display", "Display"),
    stretch: true,
    props: [
      text("name", "Name", "Joseph Brown"),
      text("subtitle", "Subtitle", "Branding summary"),
      text("preview", "Preview", "Please take a look at this one."),
      text("hint", "Hint", ""),
      text("meta", "Time", "2 hours ago"),
      list("chips", "Attachments", []),
      icon("none", "trailing", "Right icon"),
      toggle("verified", "Verified", false),
      toggle("pinned", "Pinned", false),
      toggle("selected", "Selected", false),
    ],
  }),
  def({
    ...primitive("file-card", "display", "Display"),
    props: [text("name", "File name", "Documents.pdf"), text("size", "Size", "2.8 MB")],
  }),
  def({
    ...primitive("month-calendar", "display", "Display"),
    stretch: true,
    props: [
      range("year", "Year", 2024, 2035, 2026),
      range("month", "Month", 1, 12, 12),
      range("today", "Today, 0 is none", 0, 31, 9),
      list("events", "Events", ["13: Client review", "18: Offsite"], "Day: title"),
    ],
  }),
  def({
    kind: "segmented-bar",
    level: "primitive",
    family: "display",
    category: "Display",
    href: "/charts/segmented-bar",
    name: "Segmented Bar",
    description: charts.find((c) => c.registry === "segmented-bar")?.description ?? "",
    stretch: true,
    props: [
      text("label", "Label", "Storage by type"),
      list("parts", "Parts", ["Photos: 48", "Apps: 31", "Free: 21"], "Label: value"),
      toggle("legend", "Legend", true),
    ],
  }),
  def({
    kind: "paragraph",
    level: "primitive",
    family: "text",
    category: "Text",
    name: "Paragraph",
    description: "Lines of interface text, from a small note to a heading.",
    stretch: true,
    props: [
      list("content", "Text", ["Write something here."], "**bold** and [link] work"),
      pick("size", "Size", ["sm", "xs", "md", "lg", "xl"]),
      pick("tone", "Tone", ["default", "muted"]),
      pick("weight", "Weight", ["normal", "medium", "semibold"]),
    ],
  }),
  def({
    kind: "frame",
    level: "primitive",
    family: "layout",
    category: "Layout",
    name: "Frame",
    description: "A box that lays its contents in a row or a column, for building screens like apps and dashboards.",
    props: [
      pick("direction", "Direction", ["column", "row"]),
      pick("align", "Align", ["stretch", "start", "center", "end"]),
      pick("justify", "Justify", ["start", "center", "end", "between"]),
      range("gap", "Gap", 0, 48, 8, 2),
      range("padX", "Side padding", 0, 96, 12, 4),
      range("padY", "Top and bottom padding", 0, 96, 12, 4),
      toggle("grow", "Fill leftover space", false),
      range("width", "Width, 0 is automatic", 0, 1440, 0, 4),
      range("height", "Height, 0 is automatic", 0, 1200, 0, 4),
      toggle("screen", "Screen height", false),
      pick("fill", "Fill", ["none", "surface", "muted", "tint", "glass", "brand"]),
      pick("border", "Border", ["none", "all", "top", "bottom", "left", "right"]),
      range("radius", "Corner radius", 0, 40, 0, 2),
      toggle("shadow", "Shadow", false),
      toggle("scroll", "Scrolls", false),
      pick("hideOn", "Hide on", ["never", "phone", "tablet"]),
    ],
    slots: [BACKGROUND, { name: "items", label: "Items", accepts: ["level:primitive", "level:illustration"], layout: "stack" }],
  }),
  def({
    kind: "group",
    level: "primitive",
    category: "Layout",
    name: "Group",
    description: "Items you grouped, laid out in a column, a row or freely.",
    // made by grouping a selection, never from the library
    listed: false,
    props: [
      pick("layout", "Layout", ["stack", "row", "free"]),
      pick("gap", "Gap", ["md", "sm", "lg", "none"]),
      pick("align", "Align", ["center", "start", "end"]),
      // the size it keeps once free, read from the board when it goes free
      hidden(range("w", "Width", 0, 4000, 0)),
      hidden(range("h", "Height", 0, 4000, 0)),
    ],
    slots: [{ name: "items", label: "Items", accepts: ["level:primitive", "level:illustration"], layout: "stack", freeWhen: { prop: "layout", value: "free" } }],
  }),
  // kept so earlier saves still open; grouping makes a group instead
  def({
    kind: "stack",
    listed: false,
    level: "primitive",
    family: "layout",
    category: "Layout",
    name: "Stack",
    description: "Puts what is inside it one under another.",
    props: [pick("gap", "Gap", ["md", "sm", "lg"]), pick("align", "Align", ["center", "start", "end"])],
    slots: [{ name: "items", label: "Items", accepts: ["level:primitive", "level:illustration"], layout: "stack" }],
    starter: {
      items: [
        { kind: "text", props: { content: "Stacked", style: "sans", size: "md" } },
        { kind: "text", props: { content: "One under another.", style: "sans", size: "sm" } },
      ],
    },
  }),
  def({
    kind: "row",
    listed: false,
    level: "primitive",
    family: "layout",
    category: "Layout",
    name: "Row",
    description: "Puts what is inside it side by side, wrapping on narrow screens.",
    props: [pick("gap", "Gap", ["md", "sm", "lg"]), pick("justify", "Justify", ["center", "start", "between"])],
    slots: [{ name: "items", label: "Items", accepts: ["level:primitive", "level:illustration"], layout: "row" }],
    starter: {
      items: [
        { kind: "button", props: { label: "Get started" } },
        { kind: "button", props: { label: "Learn more", variant: "secondary" } },
      ],
    },
  }),
];

const BY_KIND = new Map(DEFINITIONS.map((d) => [d.kind, d]));

export const definition = (kind: string) => BY_KIND.get(kind);

export const listed = (d: Definition) => d.listed !== false;

export const defaults = (d: Definition): Record<string, Value> => Object.fromEntries(d.props.map((p) => [p.name, p.default]));

export const family = (name: string) => DEFINITIONS.filter((d) => d.family === name);

export const matches = (selector: Selector, d: Definition) =>
  selector.startsWith("level:")
    ? d.level === selector.slice(6)
    : selector.startsWith("family:")
      ? d.family === selector.slice(7)
      : d.kind === selector;

export const accepts = (slot: SlotDef, kind: string) => {
  const d = definition(kind);
  return !!d && slot.accepts.some((s) => matches(s, d));
};

// how closely a slot asks for this kind: a named kind beats a family, which beats a whole level
export const specificity = (slot: SlotDef, kind: string) => {
  const d = definition(kind);
  const ranks = slot.accepts.filter((sel) => d && matches(sel, d)).map((sel) => (sel.startsWith("level:") ? 2 : sel.startsWith("family:") ? 1 : 0));
  return ranks.length ? Math.min(...ranks) : Infinity;
};

export const slotOf = (kind: string, name: string) => definition(kind)?.slots.find((s) => s.name === name);

// every element can be tapped and every page can move on by itself; blocks only offer their real events
export const triggers = (d: Definition) =>
  d.level === "page" ? ["after-delay"] : isPart(d.level) ? [...d.events, "tap"] : d.events;

export const canFlyInto = (from: string, to: string) => !!definition(from)?.flyInto?.includes(to);

// text styles show up in the library only while some slot lets you pick one
export const textStylesOffered = DEFINITIONS.some((d) => d.props.some((p) => p.kind === "text-style" && editable(p)));
