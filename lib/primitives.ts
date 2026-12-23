import type { ComponentItem, ComponentProp } from "@/lib/components";
import { SITE_REPO } from "@/lib/site";

const source = (slug: string) => `${SITE_REPO}/blob/main/components/ui/${slug}.tsx`;

const feedbackProp = (events: string): ComponentProp => ({
  name: "onFeedback",
  type: `(event: ${events}) => void`,
  description: "Called at each semantic moment, for wiring sound or haptics.",
});

const classNameProp: ComponentProp = {
  name: "className",
  type: "string",
  description: "Merged onto the root element.",
};

const primitive = (
  slug: string,
  item: Omit<ComponentItem, "href" | "primitive" | "registry" | "source" | "released"> & { released?: string },
): ComponentItem => ({
  href: `/components/${slug}`,
  primitive: true,
  registry: slug,
  source: source(slug),
  released: "2026-11-21",
  ...item,
});

export const primitives: ComponentItem[] = [
  primitive("button", {
    name: "Button",
    category: "buttons",
    description: "A squircle button that changes shape to show its state.",
    interaction:
      "Press and the button squashes a little under your finger. While it works, the label blurs away and the button springs down into a round spinner; when the work is done it lands on a green tick or a red cross, then grows back to its label. Focus stays on it the whole time. Honors prefers-reduced-motion: the states swap without movement.",
    props: [
      {
        name: "status",
        type: '"idle" | "loading" | "success" | "error"',
        default: '"idle"',
        options: ["idle", "loading", "success", "error"],
        description: "What the button is doing. Anything but idle shows an icon and ignores clicks.",
      },
      {
        name: "variant",
        type: '"primary" | "secondary" | "ghost" | "destructive"',
        default: '"primary"',
        options: ["primary", "secondary", "ghost", "destructive"],
        description: "The look while idle. Primary uses the brand blue.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg" | "icon"',
        default: '"md"',
        options: ["sm", "md", "lg", "icon"],
        description: "Height and padding. Icon is a square for a single icon.",
      },
      {
        name: "block",
        type: "boolean",
        default: "false",
        description: "Stretches the button to the width of its container.",
      },
      feedbackProp('"press" | "error"'),
      classNameProp,
    ],
    usage: `import { useState } from "react"
import { Button, type ButtonStatus } from "@/components/ui/pixel/button"

export function Demo() {
  const [status, setStatus] = useState<ButtonStatus>("idle")

  async function save() {
    setStatus("loading")
    await fetch("/api/save", { method: "POST" })
    setStatus("success")
    setTimeout(() => setStatus("idle"), 1500)
  }

  return <Button status={status} onClick={save}>Save changes</Button>
}`,
  }),
  primitive("heart-like", {
    name: "Heart Like",
    category: "buttons",
    released: "2026-12-22",
    description: "A heart button that fills with liquid, fire, glitching pixels or a burst of colour when you like something.",
    interaction:
      "Press the outline and the heart plays its variant. Liquid: the heart squeezes, then swells as two waves rise inside it and bubbles float up and pop, and settles solid with a small shine. Ember: the outline shivers, flames lick up inside while embers drift out of the top, and a warm glow stays at the base. Glitch: pixels light up in random order under a scanline while slices of colour tear sideways, then it snaps solid. Burst: the heart springs in solid from nothing while a ring flashes out and coloured dots fly off around it. Press again and the same animation plays backward, from wherever it is. A second tap right after liking is ignored, so a double tap never unlikes. Honors prefers-reduced-motion: the heart swaps between outline and solid at once.",
    props: [
      { name: "variant", type: '"liquid" | "ember" | "glitch" | "burst"', default: '"liquid"', options: ["liquid", "ember", "glitch", "burst"], description: "How the heart fills when liked." },
      { name: "liked", type: "boolean", control: "none", description: "Controls the state yourself. Leave it out and the button keeps its own." },
      { name: "onLikedChange", type: "(liked: boolean) => void", description: "Called with the new state on each press." },
      { name: "colors", type: "{ fill?: string; deep?: string; light?: string; glow?: string; bubble?: string; ink?: string }", description: "The solid heart, its darker shade, the light glitch slices, the flame tips and embers, the bubbles, shine and scanline, and the outline. Red with a currentColor outline by default." },
      { name: "aria-label", type: "string", default: '"Like"', description: "What the button is called for screen readers." },
      classNameProp,
    ],
    usage: `import { HeartLike } from "@/components/ui/pixel/heart-like"

export function Demo() {
  return <HeartLike variant="ember" onLikedChange={(liked) => console.log(liked)} />
}`,
  }),
  primitive("toolbar", {
    name: "Toolbar",
    category: "buttons",
    released: "2026-12-04",
    description: "A floating bar of actions, toggles, menus and fields, horizontal or upright.",
    interaction:
      "Point along the bar and one soft highlight glides from action to action. Press and an action dips under your finger; toggles like bold spring a filled tile in and out. Menu carets flip while their menu is open. In a field the placeholder rolls up letter by letter as you start typing and back down when you delete it all; when the text is sent or cleared it rises away and the placeholder rises in after it. The bar is a single tab stop: arrow keys, Home and End move through it, and fields keep their arrows for the caret. On small screens labelled actions can shrink to their icons. Honors prefers-reduced-motion: the highlight jumps, nothing scales and text only fades.",
    props: [
      {
        name: "orientation",
        type: '"horizontal" | "vertical"',
        default: '"horizontal"',
        options: ["horizontal", "vertical"],
        description: "Lays the bar out in a row or a column. Arrow keys and separators follow it.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        default: '"md"',
        options: ["sm", "md", "lg"],
        description: "Actions are 28, 36 or 44 pixels tall.",
      },
      {
        name: "variant",
        type: '"floating" | "flat"',
        default: '"floating"',
        options: ["floating", "flat"],
        description: "A raised surface with a soft shadow, or a quiet tinted one.",
      },
      {
        name: "collapse",
        type: "boolean",
        default: "false",
        description: "Below the sm breakpoint, labelled actions show only their icon. The label stays for screen readers.",
      },
      feedbackProp('"press" | "toggle"'),
      {
        name: "ToolbarButton",
        type: "ComponentProps<\"button\"> & { icon?: ReactNode; pressed?: boolean; onPressedChange?: (pressed: boolean) => void; caret?: boolean; tooltip?: ReactNode }",
        description: "One action. Children become its label; without them it is a square icon button. Setting pressed makes it a toggle.",
      },
      {
        name: "ToolbarSeparator",
        type: "ComponentProps<\"div\">",
        description: "A short hairline between groups, turned to suit the bar.",
      },
      {
        name: "ToolbarInput",
        type: "ComponentProps<\"input\">",
        description: "A borderless field that fills the spare width, for search or comments. Its placeholder and cleared text animate; control value to clear it on send.",
      },
      { name: "className", type: "string", description: "Merged onto the bar. Other props go to its root." },
    ],
    usage: `import { useState } from "react"
import { Bold, Italic, Link } from "lucide-react"
import { Toolbar, ToolbarButton, ToolbarSeparator } from "@/components/ui/pixel/toolbar"

export function Demo() {
  const [bold, setBold] = useState(false)
  const [italic, setItalic] = useState(false)

  return (
    <Toolbar aria-label="Formatting">
      <ToolbarButton icon={<Bold />} tooltip="Bold" pressed={bold} onPressedChange={setBold} />
      <ToolbarButton icon={<Italic />} tooltip="Italic" pressed={italic} onPressedChange={setItalic} />
      <ToolbarSeparator />
      <ToolbarButton icon={<Link />}>Link</ToolbarButton>
    </Toolbar>
  )
}`,
  }),
  primitive("provider-button", {
    name: "Provider Button",
    category: "buttons",
    released: "2026-12-09",
    description: "An outlined pill that carries a sign in provider's own mark.",
    interaction:
      "Hover and the mark tilts up a little; press and the pill squashes under your finger. It reads as a quiet secondary choice next to a primary button. Honors prefers-reduced-motion: no tilt and no squash.",
    props: [
      {
        name: "provider",
        type: '"google" | "github" | "gmail" | "outlook"',
        required: true,
        options: ["google", "github", "gmail", "outlook"],
        description: "Whose mark to show. The label defaults to its name.",
      },
      { name: "children", type: "ReactNode", description: "The label, for example Continue with Google." },
      feedbackProp('"press"'),
      { name: "className", type: "string", description: "Merged onto the button. Other props go to it too." },
    ],
    usage: `import { ProviderButton } from "@/components/ui/pixel/provider-button"

export function Demo() {
  return (
    <div className="grid grid-cols-2 gap-2">
      <ProviderButton provider="google" onClick={() => signIn("google")} />
      <ProviderButton provider="github" onClick={() => signIn("github")} />
    </div>
  )
}`,
  }),
  primitive("resend-timer", {
    name: "Resend Timer",
    category: "buttons",
    released: "2026-12-09",
    description: "A countdown that turns into a resend link once it runs out.",
    interaction:
      "The seconds tick down, each digit rising in as the last one leaves. At zero the line becomes a link you can press; pressing it starts the wait again. Screen readers hear the seconds left. Honors prefers-reduced-motion: the digits swap in place.",
    props: [
      { name: "seconds", type: "number", default: "30", range: [5, 60, 5], description: "How long to wait before a resend is allowed." },
      { name: "label", type: "string", default: '"Resend"', description: "The word before the countdown, and the link once it ends." },
      { name: "onResend", type: "() => void", description: "Called when the link is pressed." },
      feedbackProp('"ready" | "resend"'),
      { name: "className", type: "string", description: "Merged onto the button. Other props go to it too." },
    ],
    usage: `import { ResendTimer } from "@/components/ui/pixel/resend-timer"

export function Demo() {
  return <ResendTimer seconds={30} onResend={() => sendLink(email)} />
}`,
  }),
  primitive("mute-toggle", {
    name: "Mute Toggle",
    category: "buttons",
    released: "2026-12-23",
    description: "A speaker button that mutes and unmutes sound.",
    interaction:
      "Press to mute: the sound waves fold back into the speaker, outer one first, and a cross draws in where they were while the speaker recoils. Press again and the waves come back out, the speaker thumps forward and a faint ring travels away from it. With a label, the words roll up or down to match. Honors prefers-reduced-motion: the icon swaps at once.",
    props: [
      { name: "defaultMuted", type: "boolean", default: "false", description: "Whether it starts muted when you leave muted out." },
      { name: "muted", type: "boolean", control: "none", description: "Controls the state yourself." },
      { name: "onMutedChange", type: "(muted: boolean) => void", description: "Called with the new state on each press." },
      { name: "showLabel", type: "boolean", default: "false", description: "Shows a label beside the icon. Without it the button is a square." },
      { name: "label", type: "string", default: '"Sound on"', control: "text", description: "The label while sound plays." },
      { name: "mutedLabel", type: "string", default: '"Muted"', control: "text", description: "The label while muted." },
      { name: "variant", type: '"secondary" | "ghost"', default: '"secondary"', options: ["secondary", "ghost"], description: "A tinted surface, or none until hovered." },
      { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', options: ["sm", "md", "lg"], description: "36, 44 or 52 pixels tall." },
      { name: "mutedColor", type: "string", control: "swatch", description: "Tints the icon while muted. It dims instead by default." },
      feedbackProp('"mute" | "unmute"'),
      { name: "className", type: "string", description: "Merged onto the button. Other props go to it too." },
    ],
    usage: `import { MuteToggle } from "@/components/ui/pixel/mute-toggle"

export function Demo() {
  return <MuteToggle onMutedChange={(muted) => (video.muted = muted)} />
}`,
  }),
  primitive("download-button", {
    name: "Download Button",
    category: "buttons",
    released: "2026-12-23",
    description: "A button that shows a download from start to finish and opens the file when it is done.",
    interaction:
      "Press and the arrow keeps dropping into the tray, which dips as each one lands, while a fill sweeps across the button and the percent rolls up digit by digit. Hover a download in flight and it offers to cancel: the arrow becomes a cross and the label says Cancel. At 100% the fill becomes the finished colour, a check draws in and the label turns to Open. Screen readers hear the percent and when it is done. Honors prefers-reduced-motion: no drops, and labels swap in place.",
    props: [
      { name: "label", type: "string", default: '"Download"', control: "text", description: "The label at rest." },
      { name: "doneLabel", type: "string", default: '"Open"', control: "text", description: "The label once finished. Pressing it calls onOpen." },
      { name: "progress", type: "number", control: "none", description: "Drives the fill yourself, from 0 to 1. Leave it out to simulate a download." },
      { name: "duration", type: "number", default: "3", range: [1, 8, 0.5], description: "Seconds a simulated download takes." },
      { name: "resetAfter", type: "number", default: "3", range: [0, 10, 1], description: "Seconds it stays finished before going back to the start. 0 keeps it finished." },
      { name: "color", type: "string", default: '"#10b981"', control: "swatch", description: "The fill, the check and the finished button." },
      { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', options: ["sm", "md", "lg"], description: "36, 44 or 52 pixels tall." },
      { name: "onDownload", type: "() => void", description: "Called when pressed at rest." },
      { name: "onCancel", type: "() => void", description: "Called when a download in flight is pressed." },
      { name: "onOpen", type: "() => void", description: "Called when the finished button is pressed." },
      feedbackProp('"start" | "cancel" | "done" | "open"'),
      { name: "className", type: "string", description: "Merged onto the button. Other props go to it too." },
    ],
    usage: `import { useState } from "react"
import { DownloadButton } from "@/components/ui/pixel/download-button"

export function Demo() {
  const [progress, setProgress] = useState(0)

  return (
    <DownloadButton
      progress={progress}
      onDownload={() => download(file, setProgress)}
      onOpen={() => open(file)}
    />
  )
}`,
  }),
  primitive("archive-button", {
    name: "Archive Button",
    category: "buttons",
    released: "2026-12-23",
    description: "An archive button that gives you a few seconds to undo.",
    interaction:
      "Press and the lid flips open, a sheet tumbles in, the lid drops shut and bounces, and a ring around the box starts to drain. Until it empties the button reads Archived · Undo; press it to throw the sheet back out. Pointing at it or tabbing to it holds the ring. When the ring runs out the handle on the box snaps into a check. Honors prefers-reduced-motion: every state lands at once.",
    props: [
      { name: "label", type: "string", default: '"Archive"', control: "text", description: "The label at rest." },
      { name: "archivedLabel", type: "string", default: '"Archived"', control: "text", description: "The label once archived." },
      { name: "undoLabel", type: "string", default: '"Undo"', control: "text", description: "The action offered while the ring drains." },
      { name: "undoWindow", type: "number", default: "5", range: [2, 15, 1], description: "Seconds you have to undo." },
      { name: "pauseOnHover", type: "boolean", default: "true", description: "Holds the ring while the pointer is on the button or it has keyboard focus." },
      { name: "resetAfter", type: "number", default: "2", range: [0, 10, 1], description: "Seconds it stays archived before going back to the start. 0 keeps it archived." },
      { name: "color", type: "string", default: '"#f59e0b"', control: "swatch", description: "The ring and the archived button." },
      { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', options: ["sm", "md", "lg"], description: "36, 44 or 52 pixels tall." },
      { name: "onArchive", type: "() => void", description: "Called when pressed at rest. Hide the item here." },
      { name: "onUndo", type: "() => void", description: "Called when pressed before the ring runs out. Bring the item back here." },
      { name: "onCommit", type: "() => void", description: "Called when the ring runs out without an undo. Archive for real here." },
      feedbackProp('"archive" | "undo" | "commit"'),
      { name: "className", type: "string", description: "Merged onto the button. Other props go to it too." },
    ],
    usage: `import { ArchiveButton } from "@/components/ui/pixel/archive-button"

export function Demo() {
  return (
    <ArchiveButton
      onArchive={() => hide(thread)}
      onUndo={() => show(thread)}
      onCommit={() => archive(thread)}
    />
  )
}`,
  }),
  primitive("print-button", {
    name: "Print Button",
    category: "buttons",
    released: "2026-12-23",
    description: "A print button whose printer feeds out each page of the job.",
    interaction:
      "Press and the status light comes on, the blank page is drawn in and a page ticks out line by line, the printer jolting and the light flickering with each line. Each finished page tips off and drops out of the button, left then right, and the page count rolls on. After the last page the light goes out and a check lands on the printer. Press while printing to cancel and the page is pulled back in. Screen readers hear the page and when it is done. Honors prefers-reduced-motion: no feed, and the count swaps in place.",
    props: [
      { name: "label", type: "string", default: '"Print"', control: "text", description: "The label at rest." },
      { name: "printingLabel", type: "string", default: '"Printing"', control: "text", description: "Shown before the page count. Empty shows only the count." },
      { name: "doneLabel", type: "string", default: '"Printed"', control: "text", description: "The label once every page is out." },
      { name: "pages", type: "number", default: "3", range: [1, 12, 1], description: "Pages in the job." },
      { name: "printed", type: "number", control: "none", description: "Pages finished so far, to drive it yourself. Leave it out to simulate the job." },
      { name: "pageDuration", type: "number", default: "1.2", range: [0.8, 3, 0.1], description: "Seconds each page takes to print." },
      { name: "resetAfter", type: "number", default: "3", range: [0, 10, 1], description: "Seconds it stays finished before going back to the start. 0 keeps it finished." },
      { name: "color", type: "string", default: '"#10b981"', control: "swatch", description: "The status light, the check and the finished button." },
      { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', options: ["sm", "md", "lg"], description: "36, 44 or 52 pixels tall." },
      { name: "onPrint", type: "() => void", description: "Called when pressed at rest." },
      { name: "onCancel", type: "() => void", description: "Called when pressed while printing." },
      { name: "onDone", type: "() => void", description: "Called when the last page is out." },
      feedbackProp('"print" | "page" | "done" | "cancel"'),
      { name: "className", type: "string", description: "Merged onto the button. Other props go to it too." },
    ],
    usage: `import { PrintButton } from "@/components/ui/pixel/print-button"

export function Demo() {
  return <PrintButton pages={4} onPrint={() => window.print()} />
}`,
  }),
  primitive("input", {
    name: "Input",
    category: "inputs",
    description: "A text field whose label floats up out of the way as you type.",
    interaction:
      "The label sits inside the empty field. Focus it and the label lifts into a small blue tag above your text, with a slight overshoot. When there is an error the field shakes once, its ring turns red, and the message slides out from underneath. Honors prefers-reduced-motion: no shake, and the message appears in place.",
    props: [
      {
        name: "label",
        type: "string",
        required: true,
        description: "The field's name. It doubles as the placeholder and stays visible once filled.",
      },
      {
        name: "error",
        type: "ReactNode",
        description: "An error message. Setting it marks the field invalid and announces the message.",
      },
      feedbackProp('"error"'),
      { name: "className", type: "string", description: "Merged onto the wrapper. Other props go to the input." },
    ],
    usage: `import { Input } from "@/components/ui/pixel/input"

export function Demo() {
  return <Input label="Email" type="email" />
}`,
  }),
  primitive("textarea", {
    name: "Textarea",
    category: "inputs",
    description: "A multi-line field that grows with its text and counts down to its limit.",
    interaction:
      "Type and the field grows a line at a time instead of scrolling. With a character limit, a small ring in the corner fills as you write; near the end it turns amber and swells, the remaining count slides in beside it, and at the limit it turns red. Honors prefers-reduced-motion: the ring fills without springing.",
    props: [
      {
        name: "maxLength",
        type: "number",
        description: "The character limit. Setting it shows the countdown ring.",
      },
      {
        name: "invalid",
        type: "boolean",
        default: "false",
        description: "Marks the field invalid with a red ring and aria-invalid.",
      },
      {
        name: "rows",
        type: "number",
        description: "Sets the starting height. The field still grows past it as you type.",
      },
      feedbackProp('"error"'),
      { name: "className", type: "string", description: "Merged onto the wrapper. Other props go to the textarea." },
    ],
    usage: `import { Textarea } from "@/components/ui/pixel/textarea"

export function Demo() {
  return <Textarea placeholder="Leave a note" aria-label="Note" maxLength={140} />
}`,
  }),
  primitive("checkbox", {
    name: "Checkbox",
    category: "inputs",
    description: "A squircle checkbox that squashes, fills and draws its tick.",
    interaction:
      "Click or press Space and the box squashes like something soft being pressed. Blue blooms out from its centre, the tick draws itself in, and a faint ring pulses outward. Unchecking reverses it. A half-checked box shows a dash. Honors prefers-reduced-motion: the state changes at once.",
    props: [
      {
        name: "checked",
        type: 'boolean | "indeterminate"',
        description: "Controls the state. Leave it unset to let the checkbox manage itself.",
      },
      {
        name: "defaultChecked",
        type: 'boolean | "indeterminate"',
        default: "false",
        description: "The starting state when uncontrolled.",
      },
      {
        name: "onCheckedChange",
        type: "(checked: boolean) => void",
        description: "Called with the new state. Indeterminate always turns checked.",
      },
      feedbackProp('"toggle"'),
      classNameProp,
    ],
    usage: `import { Checkbox } from "@/components/ui/pixel/checkbox"

export function Demo() {
  return (
    <label className="flex items-center gap-3">
      <Checkbox defaultChecked />
      Email me about new releases
    </label>
  )
}`,
  }),
  primitive("switch", {
    name: "Switch",
    category: "inputs",
    description: "An on and off switch whose thumb stretches as it travels.",
    interaction:
      "Click or press Space and the thumb's front edge darts across while its back edge catches up, so it stretches like a drop of liquid and settles round. The track fills blue and a small tick draws inside the thumb. Honors prefers-reduced-motion: the thumb jumps across.",
    props: [
      {
        name: "checked",
        type: "boolean",
        description: "Controls the state. Leave it unset to let the switch manage itself.",
      },
      {
        name: "defaultChecked",
        type: "boolean",
        default: "false",
        description: "The starting state when uncontrolled.",
      },
      {
        name: "onCheckedChange",
        type: "(checked: boolean) => void",
        description: "Called with the new state.",
      },
      feedbackProp('"toggle"'),
      classNameProp,
    ],
    usage: `import { Switch } from "@/components/ui/pixel/switch"

export function Demo() {
  return (
    <label className="flex items-center gap-3">
      <Switch defaultChecked />
      Airplane mode
    </label>
  )
}`,
  }),
  primitive("radio-group", {
    name: "Radio Group",
    category: "inputs",
    description: "A list of options where the pick glides from one to the next.",
    interaction:
      "Click an option and the soft card behind the old pick slides over to it, carrying the blue dot along. Tab lands on the group once; the arrow keys move between options and pick as they go. Honors prefers-reduced-motion: the card and dot jump.",
    props: [
      {
        name: "options",
        type: "{ value: string; label: ReactNode; description?: ReactNode; disabled?: boolean }[]",
        required: true,
        description: "The choices, in order. A description shows under its label.",
      },
      {
        name: "value",
        type: "string",
        description: "Controls the picked option. Leave it unset to let the group manage itself.",
      },
      {
        name: "defaultValue",
        type: "string",
        description: "The starting pick when uncontrolled. Nothing is picked by default.",
      },
      {
        name: "onValueChange",
        type: "(value: string) => void",
        description: "Called with the newly picked value.",
      },
      feedbackProp('"select"'),
      classNameProp,
    ],
    usage: `import { RadioGroup } from "@/components/ui/pixel/radio-group"

export function Demo() {
  return (
    <RadioGroup
      aria-label="Plan"
      defaultValue="monthly"
      options={[
        { value: "monthly", label: "Monthly" },
        { value: "yearly", label: "Yearly", description: "Two months free" },
      ]}
    />
  )
}`,
  }),
  primitive("slider", {
    name: "Slider",
    category: "inputs",
    description: "A slider made of tick marks that swell under your pointer.",
    interaction:
      "A soft capsule of tick marks, filled blue up to the value. Move the pointer across it and the ticks beneath swell like a magnifier, easing off to either side. Drag or click to set the value while a small tag above follows the thumb with the number. With focus, the arrow keys step it and Home and End jump to the ends. Honors prefers-reduced-motion: the ticks hold their height.",
    props: [
      {
        name: "value",
        type: "number",
        description: "Controls the value. Leave it unset to let the slider manage itself.",
      },
      {
        name: "defaultValue",
        type: "number",
        description: "The starting value when uncontrolled. Defaults to min.",
      },
      { name: "min", type: "number", default: "0", description: "The lowest value." },
      { name: "max", type: "number", default: "100", description: "The highest value." },
      { name: "step", type: "number", default: "1", description: "The size of each step." },
      { name: "ticks", type: "number", default: "40", description: "How many tick marks draw the track." },
      {
        name: "formatValue",
        type: "(value: number) => string",
        description: "Formats the number in the tag and for screen readers, for example as a percentage.",
      },
      {
        name: "onValueChange",
        type: "(value: number) => void",
        description: "Called on every step while the value moves.",
      },
      feedbackProp('"select"'),
      {
        name: "className",
        type: "string",
        description: "Merged onto the capsule. Other props, like aria-label, go to the inner range input.",
      },
    ],
    usage: `import { Slider } from "@/components/ui/pixel/slider"

export function Demo() {
  return <Slider aria-label="Volume" defaultValue={40} formatValue={(v) => \`\${v}%\`} />
}`,
  }),
  primitive("select", {
    name: "Select",
    category: "inputs",
    description: "A select whose field grows open into its own list.",
    interaction:
      "Click the field and it grows downward into a soft panel, the options falling in one after another with the current pick ticked. A highlight glides to whatever you point at or reach with the arrow keys; Home, End and a letter jump, and Enter picks. The field then folds back up and the new value rolls in. Escape or a click outside closes it. Honors prefers-reduced-motion: it opens and closes without movement.",
    props: [
      {
        name: "options",
        type: "{ value: string; label: ReactNode; disabled?: boolean }[]",
        required: true,
        description: "The choices, in order.",
      },
      {
        name: "value",
        type: "string",
        description: "Controls the picked value. Leave it unset to let the select manage itself.",
      },
      {
        name: "defaultValue",
        type: "string",
        description: "The starting pick when uncontrolled.",
      },
      {
        name: "onValueChange",
        type: "(value: string) => void",
        description: "Called with the newly picked value.",
      },
      {
        name: "placeholder",
        type: "ReactNode",
        default: '"Choose…"',
        description: "Shown while nothing is picked.",
      },
      feedbackProp('"open" | "close" | "select"'),
      classNameProp,
    ],
    usage: `import { Select } from "@/components/ui/pixel/select"

export function Demo() {
  return (
    <Select
      aria-label="Theme"
      options={[
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
        { value: "system", label: "System" },
      ]}
    />
  )
}`,
  }),
  primitive("tabs", {
    name: "Tabs",
    category: "navigation",
    description: "A row of tabs whose pill stretches across to the one you pick.",
    interaction:
      "Click a tab and the pill's front edge reaches for it first while the back edge catches up, so the pill stretches across and settles. The panel below slides in from the side you moved toward. With focus on the tabs, the arrow keys, Home and End move and switch together. Honors prefers-reduced-motion: the pill jumps and the panel swaps in place.",
    props: [
      {
        name: "items",
        type: "{ value: string; label: ReactNode; content: ReactNode }[]",
        required: true,
        description: "The tabs and the panel each one shows.",
      },
      {
        name: "value",
        type: "string",
        description: "Controls the open tab. Leave it unset to let the tabs manage themselves.",
      },
      {
        name: "defaultValue",
        type: "string",
        description: "The starting tab when uncontrolled. Defaults to the first one.",
      },
      {
        name: "onValueChange",
        type: "(value: string) => void",
        description: "Called with the newly opened tab.",
      },
      feedbackProp('"select"'),
      classNameProp,
    ],
    usage: `import { Tabs } from "@/components/ui/pixel/tabs"

export function Demo() {
  return (
    <Tabs
      aria-label="Account"
      items={[
        { value: "profile", label: "Profile", content: <p>Your public details.</p> },
        { value: "billing", label: "Billing", content: <p>Plans and invoices.</p> },
      ]}
    />
  )
}`,
  }),
  primitive("tooltip", {
    name: "Tooltip",
    category: "overlays",
    description: "A small label that grows out of an element on hover or focus.",
    interaction:
      "Rest the pointer on the element and, after a short pause, a label grows out of the edge facing it, coming into focus from a slight blur with a little tail pointing back. Focus with the keyboard and it shows at once. Escape or moving away shrinks it away. Honors prefers-reduced-motion: the label only fades.",
    props: [
      {
        name: "content",
        type: "ReactNode",
        required: true,
        description: "What the label says.",
      },
      {
        name: "children",
        type: "ReactElement",
        required: true,
        description: "One focusable element. It gets the hover and focus handlers and aria-describedby.",
      },
      {
        name: "side",
        type: '"top" | "bottom" | "left" | "right"',
        default: '"top"',
        options: ["top", "bottom", "left", "right"],
        description: "Where the label sits. It does not flip at the screen edge.",
      },
      {
        name: "delay",
        type: "number",
        default: "300",
        range: [0, 1000, 50],
        description: "Milliseconds of hover before it shows.",
      },
      feedbackProp('"open" | "close"'),
      { name: "className", type: "string", description: "Merged onto the label." },
    ],
    usage: `import { Tooltip } from "@/components/ui/pixel/tooltip"

export function Demo() {
  return (
    <Tooltip content="Copy link">
      <button type="button">Share</button>
    </Tooltip>
  )
}`,
  }),
  primitive("popover", {
    name: "Popover",
    category: "overlays",
    description: "A panel that unfolds out of its trigger, for small forms and details.",
    interaction:
      "Click the trigger and the panel unfolds from the trigger's own outline, its contents fading in as it opens, then takes focus. Escape closes it back into the trigger and returns focus there; a click outside closes it too. Honors prefers-reduced-motion: the panel only fades.",
    props: [
      {
        name: "trigger",
        type: "ReactElement",
        required: true,
        description: "One focusable element that toggles the panel. It gets aria-expanded.",
      },
      {
        name: "open",
        type: "boolean",
        description: "Controls the panel. Leave it unset to let the popover manage itself.",
      },
      {
        name: "defaultOpen",
        type: "boolean",
        default: "false",
        description: "The starting state when uncontrolled.",
      },
      {
        name: "onOpenChange",
        type: "(open: boolean) => void",
        description: "Called whenever the panel opens or closes.",
      },
      {
        name: "side",
        type: '"top" | "bottom"',
        default: '"bottom"',
        options: ["top", "bottom"],
        description: "Which side of the trigger the panel opens on. It does not flip at the screen edge.",
      },
      {
        name: "align",
        type: '"start" | "center" | "end"',
        default: '"center"',
        options: ["start", "center", "end"],
        description: "How the panel lines up with the trigger.",
      },
      feedbackProp('"open" | "close"'),
      { name: "className", type: "string", description: "Merged onto the panel." },
    ],
    usage: `import { Popover } from "@/components/ui/pixel/popover"

export function Demo() {
  return (
    <Popover aria-label="Details" trigger={<button type="button">Details</button>}>
      Shipping takes four to six days.
    </Popover>
  )
}`,
  }),
  primitive("dialog", {
    name: "Dialog",
    category: "overlays",
    description: "A modal window that unfolds out of the button that opened it.",
    interaction:
      "Press the trigger and the page dims while the window unfolds from the button itself, growing from its outline to full size before the contents fade in. Tab stays inside it and the page behind cannot be scrolled. Escape, the close button or a click on the dimmed page folds it back into the button, and focus returns there. Opened without a trigger, it rises gently in place. Honors prefers-reduced-motion: the window only fades.",
    props: [
      {
        name: "title",
        type: "ReactNode",
        required: true,
        description: "The heading. It also names the dialog for screen readers.",
      },
      {
        name: "description",
        type: "ReactNode",
        description: "A line under the title, read out when the dialog opens.",
      },
      {
        name: "trigger",
        type: "ReactElement",
        description: "An element that opens the dialog. Leave it out when you control open yourself.",
      },
      {
        name: "open",
        type: "boolean",
        description: "Controls the dialog. Leave it unset to let the dialog manage itself.",
      },
      {
        name: "defaultOpen",
        type: "boolean",
        default: "false",
        description: "The starting state when uncontrolled.",
      },
      {
        name: "onOpenChange",
        type: "(open: boolean) => void",
        description: "Called whenever the dialog opens or closes.",
      },
      feedbackProp('"open" | "close"'),
      { name: "className", type: "string", description: "Merged onto the window." },
    ],
    usage: `import { Dialog } from "@/components/ui/pixel/dialog"

export function Demo() {
  return (
    <Dialog
      title="Invite people"
      description="They will get an email with a link."
      trigger={<button type="button">Invite</button>}
    >
      <input type="email" placeholder="name@example.com" aria-label="Email" />
    </Dialog>
  )
}`,
  }),
  primitive("dropdown-menu", {
    name: "Dropdown Menu",
    category: "overlays",
    description: "A menu of actions that blooms from its trigger.",
    interaction:
      "Click the trigger, or press the down arrow on it, and the menu blooms out of the trigger's corner, sharpening from a blur while its actions cascade in. It opens upward when there is no room below. A soft highlight glides to whatever you point at or reach with the arrow keys, Home and End; Enter picks. Escape closes it and returns focus to the trigger. Honors prefers-reduced-motion: the menu only fades and the highlight jumps.",
    props: [
      {
        name: "trigger",
        type: "ReactElement",
        required: true,
        description: "One focusable element that toggles the menu.",
      },
      {
        name: "items",
        type: '({ label: ReactNode; icon?: ReactNode; shortcut?: string; onSelect?: () => void; destructive?: boolean; disabled?: boolean } | "separator")[]',
        required: true,
        description: "The actions, in order. A separator draws a thin line; destructive turns an action red.",
      },
      {
        name: "align",
        type: '"start" | "end"',
        default: '"start"',
        options: ["start", "end"],
        description: "Which edge of the trigger the menu lines up with.",
      },
      feedbackProp('"open" | "close" | "select"'),
      { name: "className", type: "string", description: "Merged onto the menu." },
    ],
    usage: `import { DropdownMenu } from "@/components/ui/pixel/dropdown-menu"

export function Demo() {
  return (
    <DropdownMenu
      trigger={<button type="button">Options</button>}
      items={[
        { label: "Rename", onSelect: () => console.log("rename") },
        "separator",
        { label: "Delete", destructive: true },
      ]}
    />
  )
}`,
  }),
  primitive("badge", {
    name: "Badge",
    category: "display",
    description: "A small glossy label that morphs when its text, tone or count changes.",
    interaction:
      "Change what it says and the badge springs to its new width while the old text blurs up and away and the new text rises in. Its tint crossfades between tones. Numbers roll digit by digit like an odometer. Icons pop in and out. Honors prefers-reduced-motion: text and digits swap in place and the width snaps.",
    props: [
      {
        name: "tone",
        type: '"neutral" | "brand" | "success" | "warning" | "danger"',
        default: '"neutral"',
        options: ["neutral", "brand", "success", "warning", "danger"],
        control: "swatch",
        optionColors: {
          neutral: "#737373",
          brand: "#4785FF",
          success: "#10b981",
          warning: "#f59e0b",
          danger: "#ef4444",
        },
        description: "The color.",
      },
      {
        name: "variant",
        type: '"soft" | "solid" | "outline"',
        default: '"soft"',
        options: ["soft", "solid", "outline"],
        description: "A tinted fill with a hairline edge, a glossy gradient, or the edge alone.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        default: '"md"',
        options: ["sm", "md", "lg"],
        description: "20, 24 or 28 pixels tall.",
      },
      {
        name: "icon",
        type: "ReactNode",
        description: "An icon before the label that pops in and out when it changes. With no label it makes a square icon badge; give that an aria-label.",
      },
      {
        name: "children",
        type: "ReactNode",
        description: "The label. A whole number rolls digit by digit; a string morphs into the next one.",
      },
      classNameProp,
    ],
    controls: [{ name: "icons", type: "boolean", default: "true", description: "Shows an icon in each demo badge." }],
    usage: `import { Badge } from "@/components/ui/pixel/badge"

export function Demo({ live }: { live: boolean }) {
  return (
    <Badge tone={live ? "success" : "warning"}>
      {live ? "Live" : "Deploying"}
    </Badge>
  )
}`,
  }),
  primitive("avatar", {
    name: "Avatar",
    category: "display",
    description: "A portrait that sharpens in as it loads, with tinted initials, status and stacked groups.",
    interaction:
      "The photo loads lazily and sharpens in from a soft blur; hover and it eases a little closer. Until it arrives, or if it fails, the person's initials sit on a tint picked from their name. Each status idles in its own way: online sends out a soft double ping, away rocks a crescent moon, busy beats like a heart and offline holds still as a hollow ring. Hover the dot for its name. With onStatusChange, click it and the dot shrinks and steps out past the frame, then a capsule draws along the outside of the exact edge while the other statuses follow it out one by one, sized to the avatar. Pick one and the rest fall away while it slides back, steps in onto the frame and grows into the new dot. Arrow keys move between options and Escape folds them back. In a group the portraits overlap; point at the group and they fan apart, the one under the pointer lifts and its name appears. Initials, rings and dots scale with the avatar, so any size reads well. Honors prefers-reduced-motion: the photo fades, the dot holds still and the options appear in place.",
    props: [
      {
        name: "name",
        type: "string",
        required: true,
        description: "The person's name. It gives the initials, the tint and the accessible label.",
      },
      { name: "src", type: "string", description: "The photo URL. Loaded lazily unless priority is set." },
      { name: "srcSet", type: "string", description: "Sharper photos for high density screens, for example a 1x and a 2x URL." },
      {
        name: "priority",
        type: "boolean",
        default: "false",
        description: "Loads the photo right away at high priority, for avatars above the fold.",
      },
      {
        name: "size",
        type: '"xs" | "sm" | "md" | "lg" | "xl"',
        default: '"md"',
        options: ["xs", "sm", "md", "lg", "xl"],
        description: "24, 32, 44, 64 or 88 pixels square. A size class in className also works, responsive ones included.",
      },
      {
        name: "shape",
        type: '"squircle" | "circle" | "square"',
        default: '"squircle"',
        options: ["squircle", "circle", "square"],
        description: "The outline of the portrait. The status dot sits to suit it.",
      },
      {
        name: "status",
        type: '"online" | "away" | "busy" | "offline"',
        options: ["online", "away", "busy", "offline"],
        description: "Shows a status dot and adds it to the label.",
      },
      {
        name: "onStatusChange",
        type: '(status: "online" | "away" | "busy" | "offline") => void',
        description: "Makes the status dot a button that opens the status options around the avatar. Called with the one picked.",
      },
      {
        name: "ring",
        type: "boolean",
        default: "false",
        description: "Draws a brand ring around the portrait, for the current user or a selection.",
      },
      {
        name: "AvatarGroup",
        type: 'ComponentProps<"div"> & { max?: number; size?: Size; shape?: Shape; tooltips?: boolean }',
        description: "Overlaps its avatars and counts the rest past max, 4 by default. Size and shape apply to every avatar; tooltips show names on hover and are on by default.",
      },
      classNameProp,
    ],
    usage: `import { useState } from "react"
import { Avatar, AvatarGroup, type AvatarStatus } from "@/components/ui/pixel/avatar"

export function Demo() {
  const [status, setStatus] = useState<AvatarStatus>("online")

  return (
    <div className="flex items-center gap-6">
      <Avatar name="Mira Okafor" src="/mira.jpg" size="lg" status={status} onStatusChange={setStatus} />
      <AvatarGroup max={3}>
        <Avatar name="Theo Lindqvist" src="/theo.jpg" />
        <Avatar name="Ana Ruiz" />
        <Avatar name="Kenji Mori" />
        <Avatar name="Sade Bello" />
      </AvatarGroup>
    </div>
  )
}`,
  }),
  primitive("card", {
    name: "Card",
    category: "display",
    description: "A large soft squircle surface, with an optional spotlight that follows the pointer.",
    interaction:
      "A calm surface with generous squircle corners. With the spotlight on, a soft blue glow fades in under the pointer and follows it across the card. Title and description parts keep the type consistent.",
    props: [
      {
        name: "Card",
        type: "ComponentProps<\"div\">",
        description: "The surface. Children stack with an even gap.",
      },
      {
        name: "spotlight",
        type: "boolean",
        default: "false",
        description: "Adds a soft glow that follows the pointer while it is over the card.",
      },
      {
        name: "CardTitle",
        type: "ComponentProps<\"h3\">",
        description: "The heading inside a card.",
      },
      {
        name: "CardDescription",
        type: "ComponentProps<\"p\">",
        description: "Muted body text under the title.",
      },
    ],
    usage: `import { Card, CardDescription, CardTitle } from "@/components/ui/pixel/card"

export function Demo() {
  return (
    <Card>
      <CardTitle>Storage</CardTitle>
      <CardDescription>You have used 3.2 GB of 10 GB.</CardDescription>
    </Card>
  )
}`,
  }),
  primitive("separator", {
    name: "Separator",
    category: "display",
    description: "A hairline that draws itself in, with an optional label in the middle.",
    interaction:
      "A thin, quiet line that draws outward from its middle the first time it scrolls into view. A label sits in a gap at the centre, for breaks like \"or\". By default screen readers skip it. Honors prefers-reduced-motion: the line is simply there.",
    props: [
      {
        name: "orientation",
        type: '"horizontal" | "vertical"',
        default: '"horizontal"',
        options: ["horizontal", "vertical"],
        description: "Across the full width, or down the full height of its row.",
      },
      {
        name: "decorative",
        type: "boolean",
        default: "true",
        description: "Turn it off when the line marks a real break, so it is announced as a separator.",
      },
      {
        name: "label",
        type: "ReactNode",
        description: "Text shown in a gap in the middle of the line.",
      },
      classNameProp,
    ],
    usage: `import { Separator } from "@/components/ui/pixel/separator"

export function Demo() {
  return (
    <div className="flex h-5 items-center gap-3">
      Docs <Separator orientation="vertical" /> Blog
    </div>
  )
}`,
  }),
  primitive("caption", {
    name: "Caption",
    category: "display",
    released: "2026-12-09",
    description: "Quiet small print that can hold links and a bold word.",
    interaction:
      "Muted text for the lines under a heading or at the foot of a form. Links inside are underlined and darken on hover; bold words stand out in the full text color.",
    props: [
      {
        name: "size",
        type: '"sm" | "xs"',
        default: '"sm"',
        options: ["sm", "xs"],
        description: "Body size, or the smaller size for legal lines.",
      },
      { name: "children", type: "ReactNode", description: "The text. Put CaptionLink and strong inside it." },
      feedbackProp('"link"'),
      classNameProp,
    ],
    usage: `import { Caption, CaptionLink } from "@/components/ui/pixel/caption"

export function Demo() {
  return (
    <Caption size="xs">
      By continuing, you agree to the <CaptionLink href="/terms">Terms</CaptionLink> and{" "}
      <CaptionLink href="/privacy">Privacy Policy</CaptionLink>.
    </Caption>
  )
}`,
  }),
  primitive("progress", {
    name: "Progress",
    category: "feedback",
    description: "A slim bar with a glowing edge that turns green when the task is done.",
    interaction:
      "The blue fill springs forward each time the value moves, a sheen running along it and a soft glow at its leading edge. At the end it turns green and a faint ring pulses once around the track. With no value, a short bar sweeps across on a loop. Honors prefers-reduced-motion: the fill jumps, the sheen and pulse are off and the sweep holds still.",
    props: [
      {
        name: "value",
        type: "number",
        description: "How far along, from 0 to max. Leave it unset for an indeterminate sweep.",
      },
      { name: "max", type: "number", default: "100", description: "The value that means done." },
      classNameProp,
    ],
    usage: `import { Progress } from "@/components/ui/pixel/progress"

export function Demo() {
  return <Progress value={64} aria-label="Upload" />
}`,
  }),
  primitive("skeleton", {
    name: "Skeleton",
    category: "feedback",
    description: "A soft placeholder that melts into the real content once it loads.",
    interaction:
      "A muted block with a gentle sheen that sweeps across it now and then. When loading ends, it blurs away while the real content sharpens into the same spot. Screen readers skip the placeholder. Honors prefers-reduced-motion: no sheen, and the swap is a plain fade.",
    props: [
      {
        name: "loading",
        type: "boolean",
        default: "true",
        description: "Shows the placeholder while true and the children once false.",
      },
      {
        name: "children",
        type: "ReactNode",
        description: "The real content to reveal when loading ends.",
      },
      {
        name: "className",
        type: "string",
        description: "Sizes and shapes the placeholder, for example h-4 w-32 or size-11 rounded-full.",
      },
    ],
    usage: `import { Skeleton } from "@/components/ui/pixel/skeleton"

export function Demo({ user }: { user?: { name: string } }) {
  return (
    <Skeleton loading={!user} className="h-4 w-40">
      <p>{user?.name}</p>
    </Skeleton>
  )
}`,
  }),
  primitive("nav-item", {
    name: "Nav Item",
    category: "navigation",
    released: "2026-12-09",
    description: "A sidebar row with an icon, a label and room for a note on the right.",
    interaction:
      "Hover and the row lights up; press and it gives a little. The active row keeps its fill and is read out as the current page. Honors prefers-reduced-motion.",
    props: [
      { name: "icon", type: "ReactNode", description: "Drawn before the label." },
      { name: "trailing", type: "ReactNode", description: "A count or price on the right." },
      { name: "active", type: "boolean", default: "false", description: "Marks the page you are on." },
      { name: "tone", type: '"default" | "brand"', default: '"default"', options: ["default", "brand"], description: "Brand tints the row, for an upgrade link." },
      feedbackProp('"press"'), classNameProp,
    ],
    usage: `import { Inbox } from "lucide-react"
import { NavItem } from "@/components/ui/pixel/nav-item"

export function Demo() {
  return <NavItem icon={<Inbox />} active>Inbox</NavItem>
}`,
  }),
  primitive("list-item", {
    name: "List Item",
    category: "display",
    released: "2026-12-09",
    description: "A row for a person's message, with an avatar, three lines, a time and file chips.",
    interaction:
      "Press a row to open it; the selected row keeps its fill. PDF chips are red and picture chips green. Long lines are cut off with an ellipsis.",
    props: [
      { name: "name", type: "string", description: "Whose row it is. Drives the avatar, and is the title unless one is given." },
      { name: "src", type: "string", description: "A photo for the avatar." },
      { name: "shape", type: '"circle" | "squircle" | "square"', default: '"squircle"', description: "The avatar's shape." },
      { name: "title", type: "ReactNode", description: "The first line." },
      { name: "subtitle", type: "ReactNode", description: "The second line, such as a subject." },
      { name: "preview", type: "ReactNode", description: "The third line, quieter." },
      { name: "hint", type: "ReactNode", description: "Quiet words after the title, such as an address." },
      { name: "meta", type: "ReactNode", description: "A time or count on the right." },
      { name: "chips", type: "string[]", description: "Attachment names shown under the lines." },
      { name: "trailing", type: "ReactNode", description: "Anything else on the right, such as a menu icon." },
      { name: "verified", type: "boolean", default: "false", description: "Adds a verified tick." },
      { name: "pinned", type: "boolean", default: "false", description: "Adds a pin on the right." },
      { name: "selected", type: "boolean", default: "false", description: "Marks the open row." },
      feedbackProp('"press"'), classNameProp,
    ],
    usage: `import { ListItem } from "@/components/ui/pixel/list-item"

export function Demo() {
  return <ListItem name="Joseph Brown" subtitle="Branding summary" preview="Please take a look." meta="2h" />
}`,
  }),
  primitive("file-card", {
    name: "File Card",
    category: "display",
    released: "2026-12-09",
    description: "An attached file with its name, size and a download button.",
    interaction:
      "The icon follows the file type. Press download and the arrow turns into a green tick.",
    props: [
      { name: "name", type: "string", description: "The file name. Its ending picks the icon." },
      { name: "size", type: "string", description: "Shown under the name." },
      { name: "href", type: "string", description: "Where the file is. Without it the button only reports the press." },
      feedbackProp('"download"'), classNameProp,
    ],
    usage: `import { FileCard } from "@/components/ui/pixel/file-card"

export function Demo() {
  return <FileCard name="Documents.pdf" size="2.8 MB" href="/documents.pdf" />
}`,
  }),
  primitive("search-field", {
    name: "Search Field",
    category: "inputs",
    released: "2026-12-09",
    description: "A compact search box with an optional keyboard hint.",
    interaction:
      "Click anywhere on it to type, and press Enter to search.",
    props: [
      { name: "placeholder", type: "string", default: '"Search"', description: "Shown while empty, and read as its label." },
      { name: "shortcut", type: "string", description: "A key hint shown on the right. It does not bind the key." },
      { name: "onSearch", type: "(query: string) => void", description: "Called when Enter is pressed." },
      feedbackProp('"submit"'), classNameProp,
    ],
    usage: `import { SearchField } from "@/components/ui/pixel/search-field"

export function Demo() {
  return <SearchField shortcut="⌘K" onSearch={(q) => console.log(q)} />
}`,
  }),
  primitive("icon-tile", {
    name: "Icon Tile",
    category: "buttons",
    released: "2026-12-09",
    description: "A small square button that holds one icon in a colour.",
    interaction:
      "Press and the tile gives a little. Its label shows on hover and is read by screen readers.",
    props: [
      { name: "label", type: "string", description: "What it does, for the tooltip and screen readers." },
      { name: "tone", type: '"plain" | "neutral" | "dark" | "brand" | "violet" | "sky" | "amber" | "emerald"', default: '"neutral"', options: ["plain", "neutral", "dark", "brand", "violet", "sky", "amber", "emerald"], description: "The fill colour." },
      { name: "size", type: '"sm" | "md"', default: '"sm"', options: ["sm", "md"], description: "32 or 40 pixels." },
      feedbackProp('"press"'), classNameProp,
    ],
    usage: `import { Mail } from "lucide-react"
import { IconTile } from "@/components/ui/pixel/icon-tile"

export function Demo() {
  return <IconTile label="Mail" tone="violet"><Mail /></IconTile>
}`,
  }),
  primitive("month-calendar", {
    name: "Month Calendar",
    category: "display",
    released: "2026-12-09",
    description: "A month at a glance, with events written on their days.",
    interaction:
      "Press a day to select it. Today wears a filled circle.",
    props: [
      { name: "year", type: "number", description: "The year shown." },
      { name: "month", type: "number", description: "The month shown, from 1 to 12." },
      { name: "events", type: "{ day: number; title: string }[]", description: "Written on their days." },
      { name: "today", type: "number", description: "The day to mark, selected at first." },
      { name: "onSelectDay", type: "(day: number) => void", description: "Called with the day pressed." },
      feedbackProp('"select"'), classNameProp,
    ],
    usage: `import { MonthCalendar } from "@/components/ui/pixel/month-calendar"

export function Demo() {
  return <MonthCalendar year={2026} month={12} events={[{ day: 13, title: "Review" }]} />
}`,
  }),
  primitive("disclosure", {
    name: "Disclosure",
    category: "navigation",
    released: "2026-12-09",
    description: "A heading that folds the rows under it away.",
    interaction:
      "Press the heading to fold or unfold. The chevron turns and the content slides. Honors prefers-reduced-motion.",
    props: [
      { name: "title", type: "ReactNode", description: "The heading." },
      { name: "icon", type: "ReactNode", description: "Drawn between the chevron and the title." },
      { name: "action", type: "ReactNode", description: "A control at the end of the heading, such as an add button." },
      { name: "defaultOpen", type: "boolean", default: "true", description: "Whether it starts unfolded." },
      feedbackProp('"open" | "close"'), classNameProp,
    ],
    usage: `import { Disclosure } from "@/components/ui/pixel/disclosure"

export function Demo() {
  return <Disclosure title="Today">Two new messages</Disclosure>
}`,
  }),
  primitive("halo-text", {
    name: "Halo Text",
    category: "text",
    released: "2026-12-10",
    description: "Text filled with a soft multicolour gradient.",
    interaction: "Reads like plain text and stays selectable; the colours run across the letters.",
    props: [
      { name: "palette", type: '"dusk" | "ocean" | "ember" | "aurora"', default: '"dusk"', options: ["dusk", "ocean", "ember", "aurora"], description: "The colour set. Dusk runs blue to orange." },
      { name: "colors", type: "string[]", description: "Your own stops. Replaces the palette." },
      { name: "angle", type: "number", default: "90", range: [0, 360, 15], description: "Gradient direction in degrees. 90 runs left to right." },
      { name: "as", type: '"span" | "p" | "h1" | "h2" | "h3" | "h4"', default: '"span"', description: "The element to render." },
      classNameProp,
    ],
    usage: `import { HaloText } from "@/components/ui/pixel/halo-text"

export function Demo() {
  return <HaloText as="h2" className="text-4xl font-semibold">Plus</HaloText>
}`,
  }),
  primitive("chat-bubble", {
    name: "Chat Bubble",
    category: "display",
    released: "2026-12-11",
    description: "A message bubble that tells your messages from theirs.",
    interaction:
      "New bubbles spring up from their bottom corner out of a blur. Typing dots bounce inside the bubble, and when the message lands the bubble grows around it. Bubbles in a run share tightened corners. A message of one to three emojis drops the bubble and the emojis bounce in big, one after another. Hover a bubble and a smiley button and a three-dot menu appear beside it; pick an emoji and it arcs out of the picker and lands on the corner, and a few small copies float up from it. Tap the reaction and it puffs up and pops away. A tick turns into a double tick once read. Honors prefers-reduced-motion: everything fades instead of moving.",
    props: [
      { name: "from", type: '"me" | "them"', default: '"them"', options: ["me", "them"], description: "Who sent it. Yours sit on the right in brand blue." },
      { name: "group", type: '"single" | "first" | "middle" | "last"', default: '"single"', options: ["single", "first", "middle", "last"], description: "Its place in a run from one sender. The time shows under single and last." },
      { name: "typing", type: "boolean", default: "false", description: "Shows typing dots in place of the text." },
      { name: "time", type: "string", description: "Shown under the bubble." },
      { name: "status", type: '"sending" | "sent" | "read" | "failed"', options: ["sending", "sent", "read", "failed"], description: "Delivery state, shown on your own messages. failed reads Not delivered." },
      { name: "onRetry", type: "() => void", description: "Makes the Not delivered label a button that calls this." },
      { name: "onReply", type: "() => void", description: "Lets touch screens swipe the bubble toward the middle to reply, and is called when the swipe goes far enough." },
      { name: "celebrate", type: "boolean", default: "false", description: "Throws a small burst of confetti each time it turns on." },
      { name: "reaction", type: "string", description: "An emoji pinned to the corner." },
      { name: "menu", type: "DropdownMenuItem[]", description: "Actions for a three-dot button that appears beside the bubble on hover, such as reply or copy." },
      { name: "quote", type: "{ name: string; text: string }", description: "A message this one answers, shown as a small quote at the top of the bubble." },
      { name: "onQuote", type: "() => void", description: "Called when the quote is pressed, so you can take the reader to the original message. Without it the quote is not pressable." },
      { name: "deleted", type: "boolean", default: "false", description: "Swaps the message for a this message was deleted placeholder and hides reactions and actions." },
      { name: "edited", type: "boolean", default: "false", description: "Shows a small Edited label above the bubble." },
      { name: "enterFrom", type: "DOMRect", description: "Where the bubble flies in from when it first appears, such as the text in a composer. Read once on mount." },
      { name: "onReact", type: "(emoji: string) => void", description: "Shows the reaction button on hover and is called once the picked emoji lands. Picking the current reaction again removes it." },
      classNameProp,
    ],
    usage: `import { ChatBubble } from "@/components/ui/pixel/chat-bubble"

export function Demo() {
  return (
    <div className="flex w-80 flex-col">
      <ChatBubble from="them" time="9:41">Coffee later?</ChatBubble>
      <ChatBubble from="me" time="9:42" status="read">Always.</ChatBubble>
    </div>
  )
}`,
  }),
  primitive("reaction-picker", {
    name: "Reaction Picker",
    category: "inputs",
    released: "2026-12-11",
    description: "A smiley button that opens a short row of reactions to pick from.",
    interaction:
      "Press the smiley and a pill of emojis blooms open above it, or below when there is no room, each one popping in from left to right. Hover one and it lifts and grows. Arrow keys move between emojis, Enter picks, and Escape, a click outside or a scroll closes it. Honors prefers-reduced-motion: the pill fades in without movement.",
    props: [
      { name: "onSelect", type: "(emoji: string, from: DOMRect) => void", description: "Called with the picked emoji and where it sits on screen, so you can animate it out." },
      { name: "reactions", type: "string[]", description: "The emojis to offer. Six common reactions by default." },
      { name: "selected", type: "string", description: "Highlights the current pick and starts keyboard focus on it." },
      { name: "columns", type: "number", default: "6", range: [4, 8, 1], description: "How many emojis per row." },
      { name: "children", type: "ReactNode", description: "The button's icon. A smiley by default." },
      feedbackProp('"open" | "select"'),
      { name: "className", type: "string", description: "Merged onto the button. Other props go to the button too." },
    ],
    usage: `import { ReactionPicker } from "@/components/ui/pixel/reaction-picker"

export function Demo() {
  return <ReactionPicker onSelect={(emoji) => console.log(emoji)} />
}`,
  }),
  primitive("emoji-picker", {
    name: "Emoji Picker",
    category: "inputs",
    released: "2026-12-12",
    description: "A smiley button that opens every emoji, in Apple's style, with search and categories.",
    interaction:
      "Press the smiley and a panel opens above it, or below when there is no room. Type to search by name, or tap a category to glide to it; the highlighted category follows as you scroll. Hover an emoji to see it larger with its name below. Arrow keys move through the grid, Enter picks, and Escape, a click outside or a page scroll closes it. Honors prefers-reduced-motion: the panel fades in and categories jump instead of gliding.",
    props: [
      { name: "onSelect", type: "(emoji: string) => void", description: "Called with the picked emoji. The panel closes after a pick." },
      { name: "children", type: "ReactNode", description: "The button's icon. A smiley by default." },
      feedbackProp('"open" | "select"'),
      { name: "className", type: "string", description: "Merged onto the button. Other props go to the button too." },
    ],
    usage: `import { EmojiPicker } from "@/components/ui/pixel/emoji-picker"

export function Demo() {
  return <EmojiPicker onSelect={(emoji) => console.log(emoji)} />
}`,
  }),
  primitive("message-input", {
    name: "Message Input",
    category: "inputs",
    released: "2026-12-11",
    description: "A composer for chat messages with a send button.",
    interaction:
      "Type and the field grows a line at a time; the arrow turns upright as the button fills with blue. Press Enter or the button to send, and Shift+Enter for a new line. The smiley on the left opens every emoji and drops your pick in at the cursor. With attach on, the plus picks images, and you can paste or drop them too; each pops into a tray above the text with a small tilt, the cross takes one away and Backspace in an empty field takes the last. With onVoice set, an empty field shows a mic that turns into the arrow as you type. Press the mic to record: your voice flows out of a glowing red tip as a single ribbon of ink, tapering away to the left, or rises as a soft dotted mound of light from the middle, while a glow behind the send button swells as you speak. Send it and the ribbon wobbles through a distortion wave as it is pulled taut into the button, which gulps it down and sends out a ring. Press the bin or Escape and the wave is reeled into the bin, whose lid flips open to catch it, then shuts with a wobble. On send your words lift out of the field as it clears and the arrow shoots up. Honors prefers-reduced-motion: the button fades instead of growing.",
    props: [
      { name: "onSend", type: "(text: string, from: DOMRect, images: { file: File; src: string; width: number; height: number }[]) => void", description: "Called with the trimmed text when a message is sent, where the text sat on screen so you can animate it somewhere, and any attached images. Each image's src is an object URL that is now yours to revoke." },
      { name: "onVoice", type: "(note: { blob: Blob; src: string; duration: number; waveform: number[] }) => void", description: "Called with a finished recording: the audio, a URL to play it, its length in seconds and its loudness peaks. Set it and an empty field shows a mic in place of the send arrow." },
      { name: "attach", type: "boolean", default: "false", description: "Shows a plus on the left that picks images, and lets you paste or drop them into the field." },
      { name: "emoji", type: "boolean", default: "true", description: "Shows an emoji picker on the left that drops the pick in at the cursor." },
      { name: "lift", type: "boolean", default: "true", description: "Lifts the sent words out of the field. Turn it off when you fly them somewhere yourself." },
      { name: "wave", type: '"ribbon" | "glow"', default: '"ribbon"', options: ["ribbon", "glow"], description: "How your voice shows while recording: a ribbon of ink from a red tip, or a quiet mound of dotted light in the text color." },
      { name: "value", type: "string", description: "The text, when you control it. Leave it out and the field keeps its own." },
      { name: "onValueChange", type: "(value: string) => void", description: "Called as the text changes." },
      { name: "placeholder", type: "string", default: '"Message"', description: "Hint text, also used as the field label." },
      { name: "maxLength", type: "number", description: "The most characters the field takes. A count appears for the last 50, or the last fifth of a shorter limit." },
      { name: "disabled", type: "boolean", default: "false", description: "Turns the field and button off." },
      feedbackProp('"send" | "voice"'), classNameProp,
    ],
    usage: `import { MessageInput } from "@/components/ui/pixel/message-input"

export function Demo() {
  return <MessageInput placeholder="Message Luna" attach onSend={(text, _, images) => console.log(text, images)} />
}`,
  }),
  primitive("link-preview", {
    name: "Link Preview",
    category: "display",
    released: "2026-12-12",
    description: "A card that shows where a link goes: its picture, title, summary and site.",
    interaction:
      "The picture pulls into focus as it loads. Point at the card and the rest of the address unspools after the site name, so you see the real destination before you go (a card with no title shows it from the start), while the arrow slips out of its corner and a fresh one slides in. Press and the card dips; it opens in a new tab. Honors prefers-reduced-motion: nothing moves.",
    props: [
      { name: "url", type: "string", description: "Where the link goes. Its site name, path and icon are read from it." },
      { name: "title", type: "string", description: "The page title, up to two lines." },
      { name: "description", type: "string", description: "A short summary, up to two lines." },
      { name: "image", type: "string", description: "A wide preview picture. Hidden if it fails to load." },
      feedbackProp('"open"'),
      { name: "className", type: "string", description: "Merged onto the root. Text takes the current color, so it sits in tinted surfaces." },
    ],
    usage: `import { LinkPreview } from "@/components/ui/pixel/link-preview"

export function Demo() {
  return (
    <LinkPreview
      url="https://www.nasa.gov/image-of-the-day/"
      title="Image of the Day"
      image="/apod.jpg"
    />
  )
}`,
  }),
  primitive("voice-player", {
    name: "Voice Player",
    category: "display",
    released: "2026-12-12",
    description: "A voice message player with a waveform you can scrub.",
    interaction:
      "Press play and the glyph blurs into pause. A note nobody has played is a quiet dotted line; as it plays, each dot springs up into its bar and stays, so a heard note keeps its waveform. Drag or tap the waveform to jump, and arrow keys skip two seconds. Once it plays, a small speed chip appears; tap it to roll through 1×, 1.2×, 1.5× and 2×. Starting one note pauses any other on the page. Honors prefers-reduced-motion: bars and icons change without springing.",
    props: [
      { name: "src", type: "string", description: "The audio file. The play button stays off until there is one." },
      { name: "duration", type: "number", default: "0", description: "Length in seconds. Used until the file reports its own, and always for recordings that report none." },
      { name: "waveform", type: "number[]", description: "Loudness peaks from 0 to 1, any length. Without it the peaks are read from the file, and the bars stay level until they are known." },
      { name: "bars", type: "number", default: "32", range: [16, 48, 4], description: "How many bars the waveform is drawn with." },
      { name: "speeds", type: "number[]", default: "[1, 1.2, 1.5, 2]", description: "Playback speeds the chip cycles through. Pass one speed to hide the chip." },
      { name: "unplayed", type: "boolean", default: "false", description: "Starts the waveform as a dotted line that blooms as the note plays. Off, the full waveform shows from the start." },
      feedbackProp('"play" | "pause" | "speed"'),
      { name: "className", type: "string", description: "Merged onto the root. The player draws in the current text color." },
    ],
    usage: `import { VoicePlayer } from "@/components/ui/pixel/voice-player"

export function Demo() {
  return <VoicePlayer src="/note.mp3" duration={14} />
}`,
  }),
  primitive("typing-indicator", {
    name: "Typing Indicator",
    category: "display",
    released: "2026-12-11",
    description: "Three bouncing dots that show someone is typing.",
    interaction:
      "The dots rise and fall in a soft wave, brightening as they lift. They take the surrounding text color and size, with no background. Honors prefers-reduced-motion: the dots hold still.",
    props: [
      { name: "label", type: "string", default: '"Typing"', description: "Announced to screen readers." },
      classNameProp,
    ],
    usage: `import { TypingIndicator } from "@/components/ui/pixel/typing-indicator"

export function Demo() {
  return <TypingIndicator className="text-foreground/60" />
}`,
  }),
  primitive("shimmer-text", {
    name: "Shimmer Text",
    category: "text",
    released: "2026-12-11",
    description: "Text with a band of light sweeping across it, for thinking and loading labels.",
    interaction:
      "A soft band of light sweeps across the letters from left to right, pauses, and sweeps again. The rest of the text is a dimmed version of the surrounding color, so it sits quietly with no background. Honors prefers-reduced-motion: the text holds still, dimmed.",
    props: [
      { name: "children", type: "ReactNode", description: "The text to shimmer." },
      {
        name: "color",
        type: "string",
        default: '"currentColor"',
        options: ["currentColor", "#3b82f6", "#8b5cf6", "#10b981", "#f97316", "#f43f5e"],
        control: "swatch",
        optionColors: {
          currentColor: "var(--foreground)",
          "#3b82f6": "#3b82f6",
          "#8b5cf6": "#8b5cf6",
          "#10b981": "#10b981",
          "#f97316": "#f97316",
          "#f43f5e": "#f43f5e",
        },
        description: "Any CSS color for the band of light.",
      },
      { name: "duration", type: "number", default: "1.4", range: [0.5, 4, 0.1], description: "Seconds for one sweep." },
      classNameProp,
    ],
    usage: `import { ShimmerText } from "@/components/ui/pixel/shimmer-text"

export function Demo() {
  return <ShimmerText color="#3b82f6">Thinking…</ShimmerText>
}`,
  }),
];
