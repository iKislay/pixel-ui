import { createElement, type ReactNode } from "react";
import { MotionIcon } from "@/components/Description/icons";
import { PRO_REGISTRY } from "@/lib/pro";
import { charts } from "@/lib/charts";
import { backgrounds } from "@/lib/backgrounds";
import { illustrations } from "@/lib/illustrations";
import { primitives } from "@/lib/primitives";
import { PRICING_BACKGROUNDS } from "@/lib/demo-content";

export type Dependency = {
  name: string;
  icon?: ReactNode;
};

export type ComponentProp = {
  name: string;
  type: string;
  default?: string;
  required?: boolean;
  options?: string[];
  range?: [min: number, max: number, step: number];
  // text is a free field, action a row of buttons whose value changes on each press, none keeps it out of the sidebar
  control?: "swatch" | "text" | "action" | "none";
  // the control only shows while each named control holds one of the listed values
  when?: Record<string, string[]>;
  optionColors?: Record<string, string>;
  description: string;
};

export type ComponentCategory =
  | "ai"
  | "navigation"
  | "inputs"
  | "feedback"
  | "display"
  | "sections"
  | "text"
  | "buttons"
  | "overlays"
  | "modals"
  | "trends"
  | "comparison"
  | "composition"
  | "progress"
  | "flow"
  | "success"
  | "empty"
  | "files"
  | "hero"
  | "3d";

export const CATEGORY_LABELS: Record<ComponentCategory, string> = {
  ai: "AI kit",
  navigation: "Navigation",
  inputs: "Inputs",
  feedback: "Feedback",
  display: "Display",
  sections: "Sections",
  text: "Text",
  buttons: "Buttons",
  overlays: "Overlays",
  modals: "Modals",
  trends: "Trends",
  comparison: "Comparison",
  composition: "Parts of a whole",
  progress: "Progress",
  flow: "Flow",
  success: "Success",
  empty: "Empty states",
  files: "Files",
  hero: "Heroes",
  "3d": "3D",
};

export const CATEGORY_ORDER: ComponentCategory[] = [
  "display",
  "sections",
  "text",
  "buttons",
  "ai",
  "navigation",
  "inputs",
  "overlays",
  "modals",
  "feedback",
  "trends",
  "comparison",
  "composition",
  "progress",
  "flow",
  "success",
  "empty",
  "files",
  "hero",
  "3d",
];

export type ComponentItem = {
  name: string;
  href: string;
  released: string;
  category: ComponentCategory;
  description?: string;
  registry?: string;
  source?: string;
  featured?: boolean;
  primitive?: boolean;
  pro?: boolean;
  sound?: Record<string, string>;
  dependencies?: Dependency[];
  interaction?: string;
  usage?: string;
  props?: ComponentProp[];
  // sidebar knobs the demo reads that are not props of the component, so they stay out of the props table
  controls?: ComponentProp[];
  credits?: string[];
};

export const REGISTRY_HOMEPAGE = "https://github.com/ikislay/pixel-ui";
export const REGISTRY_REPO = "ikislay/pixel-ui";


export const components: ComponentItem[] = [
  {
    name: "Chat Section",
    href: "/components/chat-section",
    released: "2026-12-11",
    category: "sections",
    pro: true,
    registry: "chat-section",
    sound: { send: "send", receive: "notify", open: "tap", react: "like", copy: "copy", delete: "trash", fail: "error" },
    description: "A messaging page with a list of people, a conversation and a composer.",
    dependencies: [{ name: "lucide-react" }, { name: "motion" }],
    interaction:
      "Until you pick someone, the conversation side invites you to start one. Pick someone and the highlight slides to their row while the conversation blurs across, with the cursor ready in the composer (except on touch screens, where it would raise the keyboard). Send a message and your words lift out of the composer and become the bubble, the ticks follow the status you set, and a tiny copy of their photo glides down to rest under the newest message they have read until they write back. While typing is set, a shimmering typing… shows in the header and the list while dots in the thread wait to grow into their reply. Scroll to the top and older messages load in above without moving the one you are reading. Hover a bubble for a smiley button that opens a reaction picker; your pick arcs out of it and lands on the bubble. Tap a reaction to pop it off. Tap the quote in a reply to glide back to the original message, which gives a small pulse as it arrives. The three-dot button beside it opens Reply, which slides a quote above the composer, and Copy, which confirms with a small pill. On your own messages it also offers Edit, which loads the text into the composer under an editing strip and marks the bubble Edited once saved, and Delete: the words blur away and the bubble turns into an outlined placeholder. Scroll up to read back and a small arrow pill rises above the composer; replies that arrive meanwhile wait instead of pulling you down, and the pill turns blue and counts them. Tap it to glide to the latest. Double-tap a bubble and a heart pops where you tapped and lands on it. On touch screens, swipe a bubble toward the middle and it stretches on a rubber band while a reply arrow fills behind it; let go past the arrow to reply. A message that fails to send is marked Not delivered, with a tap to retry. With the composer empty, press the up arrow to edit your last message. Quiet day labels mark where each day starts, and while you scroll a small label under the header morphs letter by letter to the day you are reading, and opening a chat with unread messages lands on a line counting the new ones. Tap search and its icon glides across the header to become a quiet field; matches light up while every other message fades back, a rolling count shows where you are, and Enter or the arrows step through them with a pulse as each arrives. Fast scrolls make the bubbles lean by a hair before they settle, and congrats, happy birthday, 🎉 or 🥳 sets off a small burst of confetti. Send only one to three emojis and they arrive big, without a bubble. With the composer empty, press the mic to record a voice note: your voice draws a ribbon of ink from a glowing red tip, sending pulls it into the button through a distortion wave, and the bin shatters it into pixels that arc in under its open lid; it arrives as a bubble with a waveform you can play, scrub and speed up. Voice notes you haven't played start as a dotted line that blooms as they play. Press the plus, paste or drop to attach photos: they pop into a tray above the composer and arrive framed in the bubble, softening in from a blur as they load. Tap a photo and it grows out of the bubble to fill the chat; tap again or press Escape and it settles back. Send a link and it arrives as a preview card above your words; point at it to see the full address. By default each conversation takes its accent from the person's photo, so bubbles and buttons shift colour as you switch chats. Search filters people as you type, and an unsent message shows as a draft in the list. Tap the pen beside Messages and it turns into a close button, the heading becomes New chat, the search becomes a To: field, and everyone you can message slides in from the right as your conversations drift aside. Pick someone, or press Enter for the first match, and your messages slide back with their chat open; Escape goes back. On narrow screens the thread slides over the list with a back button. Honors prefers-reduced-motion.",
    props: [
      {
        name: "conversations",
        type: "ChatConversation[]",
        required: true,
        description:
          "Your data, shown exactly as you pass it, in the order you pass it. Each has an id, name and messages, and optionally avatar, status, unread, typing, draft (text waiting in the composer), subtitle (a line under the name in place of the status), hasOlder (more history to load) and readOnly (true, or a note to show in place of the composer). Add, change or remove messages and the chat follows. Keep a message's id once it is shown; a new id replays its entrance.",
      },
      {
        name: "messages",
        type: "ChatMessage[]",
        required: true,
        description:
          'On each conversation, oldest first. Each has an id, from ("me" or "them") and text, and optionally time, status ("sending", "sent", "read" or "failed"), reaction, replyTo (a message id), edited, deleted, voice: { src?, duration, waveform? }, images: { src, width?, height?, alt? }[] and link: { title?, description?, image? } for its preview card. time is shown as written; whatever comes before a clock time, like Mar 3 in Mar 3, 9:14 PM, becomes its day label, and a clock time alone means today.',
      },
      { name: "active", type: "string", description: "Id of the open conversation, when you control it with onActiveChange." },
      { name: "defaultActive", type: "string", description: "Id of the conversation open at first. Leave it out to start on a prompt to pick someone." },
      { name: "onActiveChange", type: "(conversationId: string) => void", description: "Called when someone is picked. Clear their unread count here, and load their messages if you have not." },
      {
        name: "onSend",
        type: "(conversationId: string, text: string, images: { file: File; src: string; width: number; height: number }[], replyTo?: string) => void",
        description: "Called when you send, with any attached photos and the id of the message being answered. Add the message to conversations yourself, with status sending, then move it to sent, read or failed. The composer shows only when this is set.",
      },
      { name: "onVoice", type: "(conversationId: string, note: { blob: Blob; src: string; duration: number; waveform: number[] }, replyTo?: string) => void", description: "Called when you send a voice note, with the recording. Add it to conversations as a message with voice. The mic shows only when this is set." },
      { name: "onEdit", type: "(conversationId: string, messageId: string, text: string) => void", description: "Called when an edit to your own message is saved. Without it, Edit is hidden." },
      { name: "onDelete", type: "(conversationId: string, messageId: string) => void", description: "Called when you delete your own message. Set deleted on it to leave a placeholder, or remove it. Without it, Delete is hidden." },
      { name: "onReact", type: "(conversationId: string, messageId: string, emoji: string | undefined) => void", description: "Called with the picked reaction, or undefined when it is taken off. Without it, reactions can't be added." },
      { name: "onRetry", type: "(conversationId: string, messageId: string) => void", description: "Called when Not delivered is tapped on a failed message. Without it, the label is not a button." },
      { name: "onLoadOlder", type: "(conversationId: string) => Promise<unknown> | void", description: "Called near the top of a conversation with hasOlder. Put the older messages at the start of messages. Called once per page; return a promise that rejects and scrolling up asks again." },
      { name: "onLink", type: "(url: string) => Promise<{ title?: string; description?: string; image?: string } | void>", description: "Called once per link that has no link data, to fetch its title, summary and picture for the card. Page tags can't be read from the browser, so point it at your own server route." },
      {
        name: "accent",
        type: "boolean | string",
        default: "true",
        options: ["true", "false", "#8b5cf6", "#10b981", "#f97316", "#f43f5e"],
        control: "swatch",
        optionColors: {
          true: "conic-gradient(#f43f5e, #f97316, #10b981, #3b82f6, #8b5cf6, #f43f5e)",
          false: "var(--brand)",
          "#8b5cf6": "#8b5cf6",
          "#10b981": "#10b981",
          "#f97316": "#f97316",
          "#f43f5e": "#f43f5e",
        },
        description: "true tints each conversation with a colour picked from the person's avatar; avatars must allow cross-origin reads. false keeps your brand colour. Any CSS color uses that colour everywhere.",
      },
      { name: "accentForeground", type: "string", description: "Text colour on your bubbles and accent buttons. Set it to a dark colour when the accent is light. Defaults to white." },
      { name: "reactions", type: "boolean | ((message: ChatMessage) => boolean)", default: "true", description: "Which messages can be reacted to with the picker and the double-tap heart. Pass (m) => m.from === \"them\" to leave out your own. Reactions already on messages still show." },
      { name: "maxLength", type: "number", description: "The most characters a message can have. A count appears as you near it." },
      { name: "voice", type: "boolean", default: "true", description: "Shows the mic in an empty composer for recording voice notes. Needs onVoice." },
      { name: "attachments", type: "boolean", default: "true", description: "Lets people attach photos with the plus button, paste or drop." },
      { name: "confetti", type: "boolean", default: "true", description: "Throws confetti behind congrats, happy birthday, 🎉 or 🥳." },
      { name: "swipeReply", type: "boolean", default: "true", description: "On touch screens, swipe a bubble toward the middle to reply." },
      { name: "onFeedback", type: '(event: "send" | "receive" | "open" | "react" | "copy" | "delete" | "fail") => void', description: "Called at each semantic moment, for wiring sound or haptics. The component makes no sound of its own. fail fires when a message turns failed." },
      { name: "contacts", type: "{ id: string; name: string; avatar?: string; status?: string; subtitle?: string }[]", description: "People you can start a chat with. Someone not in conversations opens an empty chat; add them when onSend or onActiveChange names their id. Passing any shows a new chat button beside the Messages heading; someone already in conversations just opens." },
      { name: "className", type: "string", description: "Merged onto the root element. Set --chat-bubble and --chat-bubble-foreground there to colour their bubbles, --chat-radius for bubble corners (default 20px) and --chat-gap for the space between messages (default 2px)." },
    ],
    controls: [
      { name: "reactions", type: "boolean", default: "true", description: "Lets people react to messages in the demo." },
      { name: "accentText", type: '"white" | "black"', description: "Text colour on your bubbles, passed as accentForeground." },
      { name: "corners", type: '"round" | "soft" | "sharp"', description: "Bubble corner radius in the demo." },
      { name: "spacing", type: '"normal" | "tight" | "airy"', description: "Gap between messages in the demo." },
    ],
    usage: `import { useState } from "react"
import { ChatSection, type ChatConversation, type ChatMessage } from "@/components/ui/pixel/chat-section"

const start: ChatConversation[] = [
  {
    id: "luna",
    name: "Luna Chen",
    status: "online",
    messages: [{ id: "1", from: "them", text: "Did the new build land?", time: "9:15" }],
  },
  { id: "matt", name: "Matt Cooper", unread: 1, messages: [{ id: "2", from: "them", text: "Pushed it to 4", time: "8:40" }] },
]

export function Demo() {
  const [conversations, setConversations] = useState(start)

  const change = (id: string, fn: (c: ChatConversation) => ChatConversation) =>
    setConversations((all) => all.map((c) => (c.id === id ? fn(c) : c)))
  const changeMessage = (id: string, messageId: string, patch: Partial<ChatMessage>) =>
    change(id, (c) => ({ ...c, messages: c.messages.map((m) => (m.id === messageId ? { ...m, ...patch } : m)) }))

  const send = async (id: string, text: string) => {
    const messageId = crypto.randomUUID()
    change(id, (c) => ({ ...c, messages: [...c.messages, { id: messageId, from: "me", text, status: "sending" }] }))
    const res = await fetch("/api/messages", { method: "POST", body: JSON.stringify({ id, text }) }).catch(() => null)
    changeMessage(id, messageId, { status: res?.ok ? "sent" : "failed" })
  }

  return (
    <ChatSection
      conversations={conversations}
      onActiveChange={(id) => change(id, (c) => ({ ...c, unread: 0 }))}
      onSend={send}
      onEdit={(id, messageId, text) => changeMessage(id, messageId, { text, edited: true })}
      onDelete={(id, messageId) => changeMessage(id, messageId, { deleted: true })}
      onReact={(id, messageId, reaction) => changeMessage(id, messageId, { reaction })}
    />
  )
}`,
  },
  {
    name: "Dot Globe",
    href: "/components/dot-globe",
    released: "2026-12-10",
    category: "ai",
    registry: "dot-globe",
    description: "A dot sphere loader for AI agents, with one animation for each state an agent can be in.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/dot-globe.tsx`,
    interaction:
      "The orb spins, scrambles, scans or ripples depending on what the agent is doing. Switching animation blends from one to the next, and changing any setting glides to its new value. Pausing coasts the orb to a stop. It sleeps while off screen. Honors prefers-reduced-motion: the orb holds still.",
    usage: `import { DotGlobe } from "@/components/ui/pixel/dot-globe"

export function AgentStatus({ state }: { state: "think" | "search" | "read" }) {
  return <DotGlobe animation={state} label="Working" />
}`,
    props: [
      {
        name: "animation",
        type: '"think" | "ponder" | "process" | "work" | "reason" | "read" | "transfer" | "search" | "compact" | "parallel"',
        default: '"think"',
        description: "Which animation runs. Changing it blends into the new one and keeps every other prop.",
      },
      {
        name: "pattern",
        type: '"rings" | "fibonacci" | "grid"',
        default: '"rings"',
        description: "How the dots are laid out on the sphere.",
      },
      { name: "dotSize", range: [1, 8, 0.5], type: "number", default: "3", description: "Diameter of the front dots in px. Back dots shrink automatically." },
      { name: "density", range: [4, 24, 1], type: "number", default: "12", description: "Rows of dots. Higher means more dots." },
      { name: "size", range: [64, 320, 8], type: "number", default: "160", description: "Width and height of the orb in px." },
      {
        name: "duration",
        range: [0.2, 5, 0.1],
        type: "number",
        default: "1",
        description: "Seconds for one turn, sweep or push. Defaults to 0.5 for process, 1.8 for compact, 2 for read and parallel, 2.4 for search.",
      },
      {
        name: "gap",
        range: [0, 2, 0.1], when: { animation: ["think", "ponder", "process", "work", "reason", "read", "transfer", "compact"] },
        type: "number",
        default: "0.4",
        description: "Seconds to rest between loops. For reason, seconds it holds once scrambled and again once solved.",
      },
      {
        name: "stagger",
        range: [0, 0.5, 0.01], when: { animation: ["ponder", "process"] },
        type: "number",
        default: "0.1",
        description: "ponder and process: seconds between one row starting and the next. Defaults to 0.14 for process.",
      },
      {
        name: "direction",
        when: { animation: ["think", "ponder", "search", "transfer"] },
        type: '"left" | "right" | "up" | "down"',
        default: '"left"',
        description: 'think, ponder and search turn left or right. transfer goes "up" to upload, the default, or "down" to download.',
      },
      { name: "from", when: { animation: ["process", "work"] }, type: '"top" | "bottom"', default: '"top"', description: "process and work: which pole the wave starts from." },
      {
        name: "lift",
        range: [0, 0.5, 0.01], when: { animation: ["process", "transfer", "parallel"] },
        type: "number",
        default: "0.16",
        description: "process, transfer and parallel: how far a ring pushes outward, as a fraction of the radius.",
      },
      {
        name: "depth",
        range: [0, 0.9, 0.01], when: { animation: ["work", "transfer", "compact", "parallel"] },
        type: "number",
        default: "0.2",
        description: "work, transfer, compact and parallel: how far a wave pulls dots inward, as a fraction of the radius. Capped at 0.9.",
      },
      { name: "width", range: [0.5, 8, 0.5], when: { animation: ["work", "transfer"] }, type: "number", default: "3.5", description: "work and transfer: how many rows the wave moves at once." },
      { name: "waves", range: [1, 4, 1], when: { animation: ["parallel"] }, type: "number", default: "2", description: "parallel: waves running at once, 1 to 4." },
      {
        name: "moves",
        range: [1, 10, 1], when: { animation: ["reason"] },
        type: "number",
        default: "4",
        description: "reason: turns in each scramble. The same turns then play back in reverse to solve it.",
      },
      { name: "tilt", range: [-45, 45, 1], type: "number", default: "18", description: "Lean toward the viewer in degrees, so the top shows." },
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
        description: "Any CSS color, including currentColor and CSS variables. Follows the text color by default.",
      },
      { name: "backOpacity", range: [0, 1, 0.05], type: "number", default: "0.2", description: "Opacity of the furthest dots. Front dots are always fully opaque." },
      { name: "paused", type: "boolean", default: "false", description: "Coasts to a stop on the current frame. Turning it off eases back up to speed." },
      { name: "label", type: "string", default: '"Thinking"', description: 'Accessible name. The wrapper has role="status".' },
    ],
  },
  {
    name: "Agent Thinking",
    href: "/components/agent-thinking",
    released: "2026-12-22",
    category: "ai",
    pro: true,
    registry: "agent-thinking",
    description: "A thinking block for AI agents that streams the model's reasoning under a spinning dot globe and a rolling timer.",
    interaction:
      "While the agent thinks, a small dot globe spins next to a timer whose digits roll up each second. Its reasoning streams in below as it arrives, the newest words tinted. When it is done the globe coasts to a stop and the label settles on how long it took. Honors prefers-reduced-motion: the globe holds still, words appear without fading and digits change without rolling.",
    usage: `import { AgentThinking } from "@/components/ui/pixel/agent-thinking"

export function Reasoning({ text, done }: { text: string; done: boolean }) {
  // text is the reasoning received so far
  return <AgentThinking text={text} thinking={!done} />
}`,
    props: [
      {
        name: "text",
        type: "string",
        required: true,
        description: "The reasoning received so far. Leave it empty to show only the globe and timer.",
      },
      {
        name: "thinking",
        type: "boolean",
        default: "false",
        description: "Spins the globe, runs the timer and streams the text. Set it to false when the agent is done.",
      },
      {
        name: "seconds",
        type: "number",
        description: "How long it thought, for replies loaded from history. Counts on its own from when thinking turns on by default.",
      },
      {
        name: "animation",
        type: '"think" | "ponder" | "process" | "work" | "reason" | "read" | "transfer" | "search" | "compact" | "parallel"',
        default: '"think"',
        description: "Which Dot Globe animation plays while it thinks.",
      },
      {
        name: "color",
        type: "string",
        default: '"#3b82f6"',
        options: ["#3b82f6", "#8b5cf6", "#10b981", "#f97316", "#f43f5e", "none"],
        control: "swatch",
        optionColors: {
          "#3b82f6": "#3b82f6",
          "#8b5cf6": "#8b5cf6",
          "#10b981": "#10b981",
          "#f97316": "#f97316",
          "#f43f5e": "#f43f5e",
          none: "var(--foreground)",
        },
        description: 'Any CSS color for the globe and the newest words. Pass "none" to use the text color.',
      },
    ],
  },
  {
    name: "Agent Timeline",
    href: "/components/agent-timeline",
    released: "2026-12-10",
    category: "ai",
    pro: true,
    registry: "agent-timeline",
    description: "A live timeline with one lane per AI agent, showing its tasks, hand-offs and the approvals waiting on you.",
    interaction:
      "Each agent gets a lane. When the timeline first appears its tasks sweep in from left to right; after that each new task wipes in and grows toward now, a light sweeping across the ones still running. Hover a block to see what it did, how long it took and which tools it used; everything it did not hand work to or from fades back, and the line to the agent it handed off to lights up. Move across the lanes and a hairline reads off the time under the cursor. A block that needs you glows; click it or press Enter to Approve or Reject right there, and Escape closes it. The top bar counts what is waiting on you, and clicking that count opens the first one. A block too narrow for its title still shows an X if it failed or a hand if it needs you. Below 520px wide the names fold into avatars and the hand-off lines hide. Honors prefers-reduced-motion: blocks appear without wiping, and nothing sweeps or glows.",
    usage: `import { AgentTimeline, type TimelineAgent, type TimelineTask } from "@/components/ui/pixel/agent-timeline"

const agents: TimelineAgent[] = [
  { id: "research", name: "Researcher", model: "nova" },
  { id: "writer", name: "Writer", model: "nova-mini" },
]

export function Team({ tasks }: { tasks: TimelineTask[] }) {
  return (
    <AgentTimeline
      agents={agents}
      tasks={tasks}
      onApprove={(task) => fetch(\`/api/tasks/\${task.id}/approve\`, { method: "POST" })}
      onReject={(task) => fetch(\`/api/tasks/\${task.id}/reject\`, { method: "POST" })}
      onOpen={(task) => window.open(\`/runs/\${task.id}\`)}
    />
  )
}`,
    props: [
      {
        name: "agents",
        type: "TimelineAgent[]",
        required: true,
        description: "One lane per agent, each with an id and name, plus an optional model and avatar. The avatar is an image URL or any icon, such as a logo; without one, initials show.",
      },
      {
        name: "tasks",
        type: "TimelineTask[]",
        required: true,
        description:
          'Each has an id, agentId, title, status ("done", "running", "waiting" or "failed") and start time, plus an optional end, handoffTo agent id, ask, summary and tools. A task with no end grows to now.',
      },
      {
        name: "span",
        type: "number",
        default: "1800000",
        description: "How much time the lanes show, in milliseconds. Defaults to the last 30 minutes.",
      },
      {
        name: "now",
        type: "number",
        description: "A clock you control, such as a faster one for demos. Without it, the lanes follow real time and update every second.",
      },
      {
        name: "onApprove",
        type: "(task: TimelineTask) => void",
        description: "Runs when Approve is pressed on a waiting task. Update the task in tasks to show the result. Without it, Approve is hidden.",
      },
      {
        name: "onReject",
        type: "(task: TimelineTask) => void",
        description: "Runs when Reject is pressed on a waiting task. Update the task in tasks to show the result. Without it, Reject is hidden.",
      },
      {
        name: "onOpen",
        type: "(task: TimelineTask) => void",
        description: "Adds an Open link to the card of any block that is not waiting.",
      },
      {
        name: "title",
        type: "string",
        default: '"Agents"',
        description: "Heading in the top bar.",
      },
    ],
  },
  {
    name: "Ai Prompt Box",
    href: "/components/ai-prompt-box",
    released: "2026-12-10",
    category: "ai",
    pro: true,
    registry: "ai-prompt-box",
    description:
      "A prompt box for typing or talking to an AI, with a model picker and the voice bar's wave of soft pixels.",
    dependencies: [{ name: "lucide-react" }, { name: "motion" }, { name: "@radix-ui/react-slot" }],
    interaction:
      "Press + to open a menu of the actions you pass, such as adding files or web search. Click the model name and the pill unfolds into a list, opening around the current model; arrow keys move the highlight and Enter picks. The picked row folds back into the pill. An effort switch at the bottom of the list sets how hard the model works, and Left and Right arrows change it too. Type to send a prompt; the wave stays still until you tap the waveform to talk, then it listens, thinks and speaks just like the Voice Bar. Honors prefers-reduced-motion: the list and the wave appear without motion.",
    usage: `import { useState } from "react";
import { Sparkles, Zap } from "lucide-react";
import { AiPromptBox } from "@/components/ui/pixel/ai-prompt-box";
import { useVoiceAudio } from "@/components/ui/pixel/voice-bar";

const models = [
  { id: "nova", name: "Nova", icon: <Sparkles className="size-4" />, description: "Best for hard work" },
  { id: "nova-mini", name: "Nova Mini", icon: <Zap className="size-4" />, description: "Quick answers" },
];

export default function Demo() {
  const [model, setModel] = useState("nova");
  const [effort, setEffort] = useState("Medium");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const audio = useVoiceAudio(stream);

  return (
    <AiPromptBox
      {...audio}
      models={models}
      model={model}
      onModelChange={setModel}
      efforts={["Low", "Medium", "High"]}
      effort={effort}
      onEffortChange={setEffort}
      onSubmit={(prompt) => fetch("/api/chat", { method: "POST", body: JSON.stringify({ model, effort, prompt }) })}
      onVoiceStart={async () => setStream(await navigator.mediaDevices.getUserMedia({ audio: true }))}
      onCancel={() => {
        stream?.getTracks().forEach((t) => t.stop());
        setStream(null);
      }}
    />
  );
}`,
    props: [
      {
        name: "models",
        type: "PromptModel[]",
        required: true,
        description:
          "Each has an id and name, plus an optional provider, icon and one-line description shown under the name. Models sharing a provider are grouped under it.",
      },
      {
        name: "model",
        type: "string",
        description: "Controls the picked model id yourself, with onModelChange. Defaults to the first model.",
      },
      {
        name: "onModelChange",
        type: "(id: string) => void",
        description: "Runs when a different model is picked.",
      },
      {
        name: "searchable",
        type: "boolean",
        description: "Shows a search field at the top of the list. On by default only when there are more than 6 models.",
      },
      {
        name: "efforts",
        type: "string[]",
        default: "[]",
        description: "The effort levels in the switch at the bottom of the model list. The switch shows once you pass some.",
      },
      {
        name: "effort",
        type: "string",
        description: "Controls the effort level yourself, with onEffortChange. Defaults to the middle level, shown beside the model name.",
      },
      {
        name: "actions",
        type: "DropdownMenuItem[]",
        description:
          'The options in the + menu, each with a label, icon and onSelect, or "separator". Defaults to Add photos and files when you pass onAttach; with neither, the + button is hidden.',
      },
      {
        name: "onAttach",
        type: "() => void",
        description: "Runs when Add photos and files is picked from the default menu.",
      },
      {
        name: "...VoiceBarProps",
        type: "VoiceBarProps",
        description:
          "Every Voice Bar prop except leading and tickOnType: state, onSubmit, onVoiceStart, onCancel, transcript, getLevel, getSpectrum and the rest work the same way.",
      },
    ],
  },
  {
    name: "Streaming Text",
    href: "/components/streaming-text",
    released: "2026-12-10",
    category: "ai",
    pro: true,
    registry: "streaming-text",
    description: "A paragraph for AI replies that shows text as it streams in, word by word.",
    interaction:
      "New words fade in at the end of the text, the newest two tinted, then settle into the body color. Honors prefers-reduced-motion: words appear without fading.",
    controls: [{ name: "stream", type: "string", control: "action", options: ["Stream again"], description: "Streams the demo reply again." }],
    usage: `import { StreamingText } from "@/components/ui/pixel/streaming-text"

export function Reply({ text, done }: { text: string; done: boolean }) {
  // text is everything received so far
  return <StreamingText text={text} streaming={!done} color="#3b82f6" />
}`,
    props: [
      {
        name: "text",
        type: "string",
        required: true,
        description: "Everything received so far. Grow it as tokens arrive.",
      },
      {
        name: "streaming",
        control: "none",
        type: "boolean",
        default: "false",
        description: "Tints the newest two words. Set it to false when the reply is complete.",
      },
      {
        name: "color",
        type: "string",
        default: '"#3b82f6"',
        options: ["#3b82f6", "#8b5cf6", "#10b981", "#f97316", "#f43f5e", "none"],
        control: "swatch",
        optionColors: {
          "#3b82f6": "#3b82f6",
          "#8b5cf6": "#8b5cf6",
          "#10b981": "#10b981",
          "#f97316": "#f97316",
          "#f43f5e": "#f43f5e",
          none: "var(--foreground)",
        },
        description: 'Any CSS color for the newest words. Pass "none" to dim the newest words instead of tinting them.',
      },
    ],
  },
  {
    name: "Cited Answer",
    href: "/components/cited-answer",
    released: "2026-12-22",
    category: "ai",
    pro: true,
    registry: "cited-answer",
    description: "An AI answer that streams in with inline citations you can open to read the quoted source.",
    interaction:
      "The answer streams in sentence by sentence; the one being written stays dark while the rest fade back, and a source chip pops in once a sentence is done. Hover, focus or tap a chip to open its source: the site, the title, the quoted passage with the part that backs the claim highlighted, and the link. The sentence it backs lights up from left to right, then a slow shimmer keeps running over it while the source is open. A chip with more than one source pages through them with the arrows or the arrow keys, and Escape closes it. When the answer is done, a sources row appears; open it to list every source, and hover one to light up each sentence that cites it. Honors prefers-reduced-motion: nothing sweeps, slides or blurs.",
    controls: [{ name: "stream", type: "string", control: "action", options: ["Stream again"], description: "Streams the demo reply again." }],
    usage: `import { CitedAnswer, type CitationSource } from "@/components/ui/pixel/cited-answer"

const sources: CitationSource[] = [
  {
    id: "mdn",
    name: "MDN",
    title: "Cache-Control header",
    url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cache-Control",
    quote: "The immutable directive tells the browser the response will not change while it is fresh.",
    highlight: "will not change while it is fresh",
  },
]

export function Answer({ done }: { done: boolean }) {
  // the last sentence is the one still streaming
  return (
    <CitedAnswer
      streaming={!done}
      sources={sources}
      sentences={[
        { text: "Mark hashed files immutable so the browser never asks for them again.", sources: ["mdn"] },
      ]}
    />
  )
}`,
    props: [
      {
        name: "sentences",
        type: "{ text: string; sources?: string[] }[]",
        required: true,
        description: "The answer so far, one entry per sentence, with the ids of the sources that back it. Grow the last one as tokens arrive.",
      },
      {
        name: "sources",
        type: "CitationSource[]",
        required: true,
        description: "Every source the sentences can cite: id, name, title, url and quote, plus an optional highlight inside the quote, date and icon. Without an icon the first letter of the name is shown.",
      },
      {
        name: "streaming",
        control: "none",
        type: "boolean",
        default: "false",
        description: "Treats the last sentence as still being written: it stays tinted and gets its chip once the next one starts. The sources row appears when this is false.",
      },
      {
        name: "accent",
        type: "string",
        default: '"#f97316"',
        options: ["#f97316", "#3b82f6", "#8b5cf6", "#10b981", "#f43f5e"],
        control: "swatch",
        optionColors: {
          "#f97316": "#f97316",
          "#3b82f6": "#3b82f6",
          "#8b5cf6": "#8b5cf6",
          "#10b981": "#10b981",
          "#f43f5e": "#f43f5e",
        },
        description: "Any CSS color for the newest words, the sweep across a cited sentence and the quote highlight.",
      },
    ],
  },
  {
    name: "AI Image Reveal",
    href: "/components/ai-image-reveal",
    released: "2026-12-10",
    category: "ai",
    registry: "ai-image-reveal",
    description:
      "An image frame for AI generation where a galaxy of glowing dots gathers into the finished picture.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/ai-image-reveal.tsx`,
    interaction:
      "While the image is generating, glowing dots swirl in a tilted galaxy. Once it is ready, the dots swoop to random places in a grid and take on the picture's colors. They then melt away one by one, the busiest details first, while the picture comes into focus underneath. The frame and dots follow light and dark mode. Honors prefers-reduced-motion: the galaxy holds still and the image fades in over it without any dot moving.",
    controls: [
      { name: "image", type: '"lake" | "desert" | "forest"', description: "The picture the demo generates." },
      { name: "aspect", type: '"4:3" | "1:1" | "16:9"', description: "The demo frame, passed as aspectRatio." },
      { name: "generate", type: "string", control: "action", options: ["Generate again"], description: "Runs the reveal again." },
    ],
    usage: `import { AIImageReveal } from "@/components/ui/pixel/ai-image-reveal"

export function Demo({ url }: { url?: string }) {
  // pass no src while the model is still working
  return (
    <AIImageReveal
      src={url}
      alt="Mountain lake at sunset"
      prompt="A quiet lake beneath the mountains"
      aspectRatio={4 / 3}
    />
  )
}`,
    props: [
      {
        name: "src",
        type: "string | null",
        description: "URL of the finished image. Leave it out while generating; the reveal plays once it loads.",
      },
      {
        name: "alt",
        type: "string",
        description: "Alternative text for the finished image.",
      },
      {
        name: "generating",
        control: "none",
        type: "boolean",
        description: "Holds the cloud even when src is set. Defaults to true only while src is empty.",
      },
      {
        name: "aspectRatio",
        control: "none",
        type: "number",
        default: "1",
        description: "Width divided by height of the frame. The image is cropped to cover it.",
      },
      {
        name: "prompt",
        type: "string",
        description: "Caption shown under the frame.",
      },
      {
        name: "generatingLabel",
        type: "string",
        default: '"Generating…"',
        description: "Announced to screen readers while the image is generating.",
      },
      {
        name: "colors",
        type: "string[]",
        description: "Hex colors for the glowing dots. Defaults to violet, indigo, blue, cyan, pink and amber, in deeper shades on a light frame.",
      },
      {
        name: "density",
        range: [0.5, 2, 0.5],
        type: "number",
        default: "1",
        description: "How many dots make up the galaxy, from 0.4 to 2. Higher means smaller, finer dots.",
      },
      {
        name: "duration",
        range: [1, 6, 0.2],
        type: "number",
        default: "3.2",
        description: "Seconds the reveal takes, from gathering to sharp.",
      },
      {
        name: "crossOrigin",
        control: "none",
        type: '"anonymous" | "use-credentials" | ""',
        default: '"anonymous"',
        description: "CORS mode for loading the image. Without CORS the dots keep their own colors instead of the picture's.",
      },
      {
        name: "onReveal",
        type: "() => void",
        description: "Runs when the image is fully sharp.",
      },
      {
        name: "onImageError",
        type: "() => void",
        description: "Runs when the image fails to load. The dots keep swirling.",
      },
      {
        name: "ref",
        type: "Ref<{ replay(): void }>",
        description: "Call replay() to play the reveal again.",
      },
    ],
  },
  {
    name: "Voice Bar",
    href: "/components/voice-bar",
    released: "2026-11-25",
    category: "ai",
    pro: true,
    registry: "voice-bar",
    description:
      "A prompt bar for typing or talking to an AI, with a wave of soft pixels along the bottom that listens, thinks and speaks.",
    dependencies: [{ name: "lucide-react" }],
    interaction:
      "Type and the prompt grows line by line up to six lines, with a tick in the wave under each key; Enter sends and Shift+Enter adds a line. Tap the waveform and it splits into a mic and a close button while sparks fly out to light a wave along the bottom edge. The wave moves with your voice, and each new word you say forms out of it before the text appears. Muting flattens it into a dotted line. While the reply is worked out, the wave cools into a beam that sweeps side to side, then swells in the middle as the reply is spoken. Press the X or Escape to pull everything back into the button. Honors prefers-reduced-motion: the wave holds still and controls swap without sparks.",
    usage: `import { useState } from "react";
import { VoiceBar, useVoiceAudio } from "@/components/ui/pixel/voice-bar";

export default function Demo() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const audio = useVoiceAudio(stream);

  return (
    <VoiceBar
      {...audio}
      onSubmit={(prompt) => fetch("/api/chat", { method: "POST", body: prompt })}
      onVoiceStart={async () => setStream(await navigator.mediaDevices.getUserMedia({ audio: true }))}
      onCancel={() => {
        stream?.getTracks().forEach((t) => t.stop());
        setStream(null);
      }}
    />
  );
}`,
    props: [
      {
        name: "state",
        type: '"idle" | "listening" | "thinking" | "speaking"',
        options: ["idle", "listening", "thinking", "speaking"],
        description:
          "Controls the mode yourself, with onStateChange. Leave it out and the bar moves on its own: the waveform starts listening, X returns to idle.",
      },
      {
        name: "onSubmit",
        type: "(value: string) => unknown",
        description:
          "Runs when a typed prompt is sent. Return a promise to show Thinking until it settles; a rejection puts the prompt back and shows the error's message.",
      },
      {
        name: "onVoiceStart",
        type: "() => void",
        description: "Runs when the waveform button starts voice mode. Start the microphone here.",
      },
      {
        name: "onCancel",
        type: "() => void",
        description: "Runs when voice mode ends through the X button or Escape.",
      },
      {
        name: "transcript",
        type: "string",
        description:
          "Live dictation or the streamed reply. Each new word forms out of the wave while listening or speaking.",
      },
      {
        name: "getLevel",
        type: "() => number",
        description:
          "Read every frame for loudness from 0 to 1. Spread useVoiceAudio(stream) to get it and getSpectrum. Without it, the wave rests at a low, steady level.",
      },
      {
        name: "getSpectrum",
        type: "() => ArrayLike<number>",
        description: "Read every frame for 8 frequency bands from 0 to 1, low to high. Shapes the crest of the wave.",
      },
      {
        name: "muted",
        type: "boolean",
        default: "false",
        description: "Controls the mic toggle yourself, with onMutedChange.",
      },
      {
        name: "value",
        type: "string",
        description: "Controls the typed prompt yourself, with onValueChange.",
      },
      {
        name: "attachments",
        type: "ReactNode",
        description: "Chips shown above the prompt. The row folds open when set and closed when empty.",
      },
      {
        name: "error",
        type: "ReactNode",
        description: "A message shown under the prompt, such as a blocked microphone.",
      },
      {
        name: "leading",
        type: "ReactNode",
        description: "Replaces the + button on the left, for example with a mode picker. Pass null to hide it.",
      },
      {
        name: "onAttach",
        type: "() => void",
        description: "Runs when the + button is pressed. A ripple runs out of the button into the wave.",
      },
      {
        name: "placeholder",
        type: "string",
        default: '"Ask me anything..."',
        description: "Placeholder and accessible label of the prompt.",
      },
      {
        name: "disabled",
        type: "boolean",
        default: "false",
        description: "Turns off typing and every button.",
      },
      {
        name: "tickOnType",
        type: "boolean",
        default: "true",
        description: "Sends a tick through the wave under each key. Set it to false to keep the wave for voice only.",
      },
      {
        name: "ref",
        type: "Ref<{ pulse(options?) }>",
        description:
          'Call pulse({ kind, origin }) to send a "ripple", "wipe" or "tick" through the wave from an element or a 0 to 1 position.',
      },
    ],
  },
  {
    name: "Passkey Button",
    href: "/components/passkey-button",
    primitive: true,
    released: "2026-11-25",
    category: "buttons",
    registry: "passkey-button",
    description:
      "A passkey sign-in button with a fingerprint that scans while it waits and draws into a check once verified.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/passkey-button.tsx`,
    interaction:
      "Hover and a dithered glow follows your cursor while the fingerprint wakes. Press and the sensor gives under your finger. While it verifies, the print is captured ridge by ridge from the core outward, a scan line sweeps it and the label shimmers. On success the ridges fold into a green check, a ring pulses out and a wave sweeps the pill. On failure the ridges jitter out of line, the button shakes and the reason appears below. Labels change letter by letter while the button eases to its new width. Honors prefers-reduced-motion: the print shows fully captured and states swap without glow, sweeps or shake.",
    usage: `import { PasskeyButton } from "@/components/ui/pixel/passkey-button";
import { startAuthentication } from "@simplewebauthn/browser";

export default function Demo() {
  return (
    <PasskeyButton
      onVerify={async () => {
        const options = await fetch("/api/passkey/options").then((r) => r.json());
        const response = await startAuthentication({ optionsJSON: options });
        const res = await fetch("/api/passkey/verify", {
          method: "POST",
          body: JSON.stringify(response),
        });
        if (!res.ok) throw new Error("That passkey wasn't recognized.");
      }}
    />
  );
}`,
    props: [
      {
        name: "onVerify",
        type: "() => unknown",
        description:
          "Runs on click. Return a promise to scan until it settles: resolve to verify, throw an Error to show its message. A plain return verifies at once.",
      },
      {
        name: "status",
        type: '"idle" | "scanning" | "verified" | "error"',
        options: ["idle", "scanning", "verified", "error"],
        description:
          "Controls the state yourself. Leave it out and onVerify drives it.",
      },
      {
        name: "onStatusChange",
        type: "(status) => void",
        description: "Called whenever the state changes.",
      },
      {
        name: "labels",
        type: "Partial<Record<status, string>>",
        description:
          'Overrides the text per state. Defaults are "Sign in with passkey", "Verifying passkey", "Verified" and "Try again".',
      },
      {
        name: "errorMessage",
        type: "ReactNode",
        description:
          "Shown under the button on error, in place of the thrown error's message.",
      },
      {
        name: "variant",
        type: '"surface" | "primary" | "outline"',
        default: '"surface"',
        options: ["surface", "primary", "outline"],
        description: "The button's surface.",
      },
      {
        name: "size",
        type: '"default" | "lg"',
        default: '"default"',
        options: ["default", "lg"],
        description: "46px or 54px tall.",
      },
      {
        name: "fullWidth",
        type: "boolean",
        default: "false",
        description: "Stretches the button to fill its container.",
      },
      {
        name: "resetAfter",
        type: "number",
        default: "0",
        description:
          "Milliseconds after Verified to return to idle. 0 keeps it verified until clicked.",
      },
      {
        name: "className",
        type: "string",
        description: "Classes applied to the root element.",
      },
    ],
  },
  {
    name: "Metal Button",
    href: "/components/metal-button",
    primitive: true,
    released: "2026-11-20",
    category: "buttons",
    registry: "metal-button",
    description:
      "A liquid metal ring with a wandering halo for buttons, icons, text and badges.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/metal-button.tsx`,
    interaction:
      "A thin ring of liquid metal flows around the button, with a soft halo of light drifting slowly around its edge. Hover the ring and it dents under the cursor; press and the dent goes deeper. Nearby elements and text catch a tint of the halo as it passes them. Text and badges shimmer with the same metal. Honors prefers-reduced-motion: the metal and halo hold still, and only the dent follows the cursor. On slow loads, older machines or browsers without WebGL, a still metal ring shows instead.",
    props: [
      {
        name: "preset",
        type: '"chromatic" | "silver" | "gold"',
        default: '"chromatic"',
        options: ["chromatic", "silver", "gold"],
        description: "The metal. Each one has a dark and a light tuning.",
      },
      {
        name: "variant",
        type: '"button" | "circle"',
        default: '"button"',
        options: ["button", "circle"],
        description: "Button follows the child's corner radius; circle rounds the ring fully.",
      },
      {
        name: "strength",
        type: "number",
        default: "1",
        range: [0, 1, 0.01],
        description: "From 0 to 1. Scales the opacity of the metal and its glow.",
      },
      {
        name: "theme",
        type: '"light" | "dark"',
        options: ["light", "dark"],
        description: "Picks the preset's tuning. Left unset, it follows the page's text color.",
      },
      {
        name: "innerShadow",
        type: "boolean",
        default: "false",
        options: ["true", "false"],
        description: "Adds a light rim along the top inside edge of the ring.",
      },
      {
        name: "reflectionTargets",
        type: "RefObject<HTMLElement>[]",
        description: "Neighbouring elements that catch a light rim on the edge facing the metal. It sets their box-shadow.",
      },
      {
        name: "disableGlow",
        type: "boolean",
        default: "false",
        options: ["true", "false"],
        description: "Turns off the halo and the reflections.",
      },
      {
        name: "glowGain",
        type: "number",
        default: "1",
        range: [0, 3, 0.05],
        description: "Multiplies the halo's brightness.",
      },
      {
        name: "paused",
        type: "boolean",
        default: "false",
        options: ["true", "false"],
        description: "Freezes the flow. The cursor dent still works.",
      },
      {
        name: "MetalText font",
        type: "string",
        description: "CSS font shorthand for the metal text, like \"500 24px/1.2 Inter\". Takes preset, theme, strength and paused too.",
      },
      {
        name: "MetalText color",
        type: "string",
        default: '"#e2e2e2"',
        description: "Tints the metal text, and colors it when WebGL is missing.",
      },
      {
        name: "useMetalBend(ref)",
        type: "RefObject<HTMLElement>",
        description: "Pass the ref you gave MetalButton to dent the ring under the cursor.",
      },
      {
        name: "useMetalTextReflection(metalRef, textRef)",
        type: "RefObject<HTMLElement>",
        description: "Makes a text element catch the halo with a soft colored text shadow.",
      },
    ],
    controls: [
      { name: "bend", type: "boolean", default: "true", description: "Bends the demo button toward the cursor." },
      { name: "reflect", type: "boolean", default: "true", description: "Reflects the demo button in the text beside it." },
    ],
    usage: `import { useRef } from "react"
import { ArrowUp } from "lucide-react"
import { MetalBadge, MetalButton, MetalText, useMetalBend } from "@/components/ui/pixel/metal-button"

export function Demo() {
  const ref = useRef<HTMLDivElement>(null)
  useMetalBend(ref)

  return (
    <div className="flex items-center gap-6">
      <MetalButton preset="chromatic">
        <button className="rounded-full bg-black px-6 py-3 text-white">Upgrade to Pro</button>
      </MetalButton>
      <MetalButton ref={ref} variant="circle" innerShadow>
        <button aria-label="Send" className="flex size-12 items-center justify-center rounded-full bg-black text-white">
          <ArrowUp />
        </button>
      </MetalButton>
      <MetalText font="500 24px/1.2 Inter">Pro</MetalText>
      <MetalBadge>New</MetalBadge>
    </div>
  )
}`,
  },
  {
    name: "Voice Glow",
    href: "/components/voice-glow",
    released: "2026-11-20",
    category: "ai",
    pro: true,
    registry: "voice-glow",
    description:
      "A colorful glow that rises from the bottom edge of any element and blooms with a voice.",
    interaction:
      "Talk and soft lobes of color climb up from the bottom edge, taller in the middle, then sink back when you stop. While the reply is being worked out, the lobes gather into one beam that sweeps side to side. The glow follows the rounded corners of whatever it wraps. Honors prefers-reduced-motion: the lobes stop drifting and the beam holds still in the middle.",
    usage: `import { useRef } from "react";
import { VoiceGlow, useMicrophone } from "@/components/ui/pixel/voice-glow";

export default function Demo({ thinking }: { thinking: boolean }) {
  const mic = useMicrophone();

  return (
    <>
      <VoiceGlow stream={mic.stream} processing={thinking} className="w-[350px]">
        <input className="h-14 w-full rounded-2xl border px-4" placeholder="Ask anything" />
      </VoiceGlow>
      <button onClick={mic.state === "live" ? mic.stop : mic.start}>
        {mic.state === "live" ? "Stop" : "Listen"}
      </button>
    </>
  );
}

// without a mic, drive it yourself with 0 to 1, as a number or a per-frame getter
export function Driven() {
  const meter = useRef(0);
  return (
    <VoiceGlow level={() => meter.current}>
      <div className="h-40 rounded-3xl border" />
    </VoiceGlow>
  );
}`,
    props: [
      {
        name: "type",
        type: '"default" | "pill" | "mobile"',
        default: '"default"',
        options: ["default", "pill", "mobile"],
        description: "Geometry preset: a chat input, a small recording pill, or the bottom of a phone screen. Sets the default reach and blur.",
      },
      {
        name: "stream",
        type: "MediaStream | null",
        description: "Audio to react to, usually from useMicrophone. Wins over level.",
      },
      {
        name: "level",
        type: "number | (() => number)",
        description: "Input from 0 to 1 when there is no stream. Pass a function to have it read every frame.",
      },
      {
        name: "processing",
        type: "boolean",
        default: "false",
        description: "Gathers the glow into one beam that sweeps side to side.",
      },
      {
        name: "colorVariant",
        type: '"colorful" | "mono" | "ocean" | "sunset" | "forest" | "candy" | "ice" | "gold"',
        default: '"colorful"',
        options: ["colorful", "mono", "ocean", "sunset", "forest", "candy", "ice", "gold"],
        description: "Named palette for the lobes.",
      },
      {
        name: "colors",
        type: "string[]",
        description: "Your own lobe colors, up to 7. Overrides colorVariant.",
      },
      {
        name: "bandColors",
        type: "{ core?: string; above?: string; mid?: string; below?: string }",
        description: "Extra bands: core is a bright line on the edge, mid a band just above it, above a haze higher up, and below a spill under the element. Each shows only when set.",
      },
      {
        name: "sensitivity",
        range: [0, 4, 0.05],
        type: "number",
        default: "1.5",
        description: "Gain applied to the input before the threshold.",
      },
      {
        name: "threshold",
        range: [0, 0.5, 0.01],
        type: "number",
        default: "0.05",
        description: "Input below this, from 0 to 1, is treated as silence.",
      },
      {
        name: "attack",
        range: [0, 0.5, 0.01],
        type: "number",
        default: "0.06",
        description: "Seconds the glow takes to rise toward a louder input.",
      },
      {
        name: "release",
        range: [0, 1.5, 0.01],
        type: "number",
        default: "0.35",
        description: "Seconds the glow takes to fall back after the input drops.",
      },
      {
        name: "reach",
        range: [0, 1, 0.01],
        type: "number",
        description: "How high the glow can climb, as a share of the element's height. Defaults to 0.9, 1 or 0.4 for default, pill and mobile.",
      },
      {
        name: "spread",
        range: [0, 1, 0.01],
        type: "number",
        default: "0.8",
        description: "How far apart the lobes sit across the width, from 0 to 1.",
      },
      {
        name: "flow",
        range: [0, 1, 0.01],
        type: "number",
        default: "0.5",
        description: "How fast and far the lobes drift and wobble, from 0 to 1.",
      },
      {
        name: "bend",
        range: [0, 1, 0.01],
        type: "number",
        default: "0.5",
        description: "How much shorter the lobes are toward the sides, from 0 to 1.",
      },
      {
        name: "idle",
        range: [0, 1, 0.01],
        type: "number",
        default: "0.12",
        description: "Height the glow rests at during silence, from 0 to 1.",
      },
      {
        name: "theme",
        type: '"dark" | "light" | "auto" | "dither"',
        default: '"auto"',
        options: ["auto", "dark", "light", "dither"],
        description: "dark lightens what it covers, light paints over it, auto follows the dark class. dither draws the glow in 4 pixel dots that thin out toward its edges.",
      },
      {
        name: "strength",
        range: [0, 1, 0.01],
        type: "number",
        default: "1",
        description: "Opacity of the effect, from 0 to 1.",
      },
      {
        name: "active",
        type: "boolean",
        default: "true",
        description: "Turn off to fade the glow out.",
      },
      {
        name: "paused",
        type: "boolean",
        default: "false",
        description: "Freezes the glow where it is.",
      },
      {
        name: "scale",
        range: [0.25, 2, 0.05],
        type: "number",
        default: "1",
        description: "Multiplies the size and blur of the lobes.",
      },
      {
        name: "className",
        type: "string",
        description: "Classes applied to the root, which wraps your element.",
      },
    ],
  },
  {
    name: "Poster Sphere",
    href: "/components/poster-sphere",
    released: "2026-11-19",
    category: "sections",
    registry: "poster-sphere",
    description:
      "A movie browser that swells an endless wall of posters under a lens and opens each film in a full screen view.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/poster-sphere.tsx`,
    dependencies: [
      {
        name: "motion",
        icon: createElement(MotionIcon, { className: "h-4 w-4" }),
      },
    ],
    interaction:
      "Drag the wall in any direction; posters swell as they slide under the bulge in the middle, squeeze around its edge and never run out. The bulge leans and stretches the way you drag, then eases back to round. Let go and it glides on, then settles with a poster in the middle. With hover movement, the bulge drifts toward the cursor, and pushing it toward an edge slides the wall that way. Click a poster or press Enter and it peels off the wall like a sheet of paper, rising and tilting as it morphs from its warped shape into a full screen view that stops the page from scrolling. Close it with the button, Escape or a click outside and it lays itself back into its spot. Arrow keys step one poster at a time. Honors prefers-reduced-motion: the wall follows your drag without gliding, the bulge stays still and round, hover sliding is off, and the full screen view fades in and out instead of lifting.",
    props: [
      {
        name: "movies",
        type: "{ title: string; year: number; genre: string; rating: number; tagline: string; synopsis: string; poster: string }[]",
        required: true,
        description:
          "The films on the wall, repeated to fill it. poster is an image URL; rating is out of 100.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        default: '"md"',
        options: ["sm", "md", "lg"],
        description: "Poster width on the flat wall: 22, 30 or 42 pixels; the centre of the bulge magnifies about three times. Smaller posters fit more but cost more to draw.",
      },
      {
        name: "smoothness",
        type: '"snappy" | "smooth" | "floaty"',
        default: '"smooth"',
        options: ["snappy", "smooth", "floaty"],
        description: "How closely the wall trails your drag and how far it glides after you let go.",
      },
      {
        name: "movement",
        type: '"drag" | "hover"',
        default: '"drag"',
        options: ["drag", "hover"],
        description: "drag moves only while dragging. hover also drifts the bulge toward the cursor and slides the wall near its edges.",
      },
      {
        name: "className",
        type: "string",
        description: "Classes applied to the root. Give it a height; the wall fills it.",
      },
    ],
    usage: `import { PosterSphere } from "@/components/ui/pixel/poster-sphere"

const movies = [
  { title: "The Last Lamplighter", year: 2024, genre: "Drama", rating: 88, tagline: "One street still glows.", synopsis: "A lamplighter keeps one street lit after the city goes electric.", poster: "https://picsum.photos/seed/lamp/400/600" },
  { title: "Low Tide", year: 2025, genre: "Mystery", rating: 91, tagline: "The sea gives things back.", synopsis: "A harbour town finds a door in the sand every full moon.", poster: "https://picsum.photos/seed/tide/400/600" },
  { title: "Paper Satellites", year: 2026, genre: "Adventure", rating: 84, tagline: "Fold. Launch. Hope.", synopsis: "Two sisters send a paper probe into orbit and it answers.", poster: "https://picsum.photos/seed/paper/400/600" },
]

export function Demo() {
  return <PosterSphere movies={movies} movement="hover" className="h-[640px] w-full" />
}`,
  },
  {
    name: "Distortion Wave",
    href: "/components/distortion-wave",
    released: "2026-11-16",
    category: "feedback",
    pro: true,
    registry: "distortion-wave",
    description:
      "A wrapper that carries one view into another with a colourful WebGL wave.",
    dependencies: [{ name: "distortion-waves" }],
    interaction:
      "Press the control that changes the view and a wave opens from it, bending the old view as it passes and leaving the new one behind. Pressing it again collapses the wave back into the control. The controls in the overlay stay sharp and clickable the whole time. Honors prefers-reduced-motion: the views crossfade instead.",
    controls: [
      { name: "live", type: '"on" | "animations" | "off"', description: "Whether the picture under the wave keeps moving." },
      { name: "capture", type: '"picture" | "colour only"', description: "Whether the wave bends a capture of the page or only its colours." },
      { name: "resolution", type: '"display" | "1x" | "0.5x"', description: "The pixel ratio of the capture." },
      { name: "reducedMotion", type: '"system" | "always" | "never"', description: "Whether the demo follows the reduced motion setting." },
      { name: "scrub", type: "boolean", default: "false", description: "Holds every wave at one point." },
      { name: "progress", type: "number", default: "0.4", range: [0, 1, 0.01], when: { scrub: ["on"] }, description: "Where the waves are held." },
      { name: "anticipation", type: "number", default: "0.5", range: [0, 1.5, 0.05], description: "Anticipation, passed in waveStyle." },
      { name: "travel", type: "number", default: "2.28", range: [0.5, 6, 0.05], description: "Travel, passed in waveStyle." },
      { name: "returnSpeed", type: "number", default: "1.45", range: [0.5, 4, 0.05], description: "Return speed, passed in waveStyle." },
      { name: "linger", type: "number", default: "-0.35", range: [-1, 1, 0.05], description: "Linger, passed in waveStyle." },
      { name: "rimFade", type: "number", default: "3.03", range: [0.5, 6, 0.05], description: "Edge fade, passed in waveStyle." },
      { name: "amplitude", type: "number", default: "34", range: [0, 80, 1], description: "Amplitude, passed in waveStyle." },
      { name: "lensWidth", type: "number", default: "150", range: [30, 300, 5], description: "Lens width, passed in waveStyle." },
      { name: "swell", type: "number", default: "22", range: [0, 60, 1], description: "Swell, passed in waveStyle." },
      { name: "aberration", type: "number", default: "0.78", range: [0, 2, 0.02], description: "Aberration, passed in waveStyle." },
      { name: "blur", type: "number", default: "18", range: [0, 50, 1], description: "Blur, passed in waveStyle." },
      { name: "strength", type: "number", default: "0.92", range: [0, 1.5, 0.02], description: "Colour strength, passed in waveStyle." },
      { name: "pull", type: "number", default: "24", range: [0, 60, 1], description: "Pull, passed in waveStyle." },
      { name: "inhale", type: "number", default: "56", range: [0, 120, 1], description: "Inhale, passed in waveStyle." },
      { name: "rimWidth", type: "number", default: "14", range: [0, 40, 1], description: "Edge width, passed in waveStyle." },
      { name: "rimStrength", type: "number", default: "0.82", range: [0, 1.5, 0.02], description: "Edge strength, passed in waveStyle." },
      { name: "rimPulse", type: "number", default: "0.6", range: [0, 1.5, 0.05], description: "Edge pulse, passed in waveStyle." },
      { name: "hairlineWidth", type: "number", default: "1.5", range: [0, 4, 0.1], description: "Hairline width, passed in waveStyle." },
      { name: "hairlineOpacity", type: "number", default: "0.9", range: [0, 1, 0.05], description: "Hairline opacity, passed in waveStyle." },
      { name: "particleCount", type: "number", default: "64", range: [0, 200, 1], description: "Count, passed in waveStyle." },
      { name: "particleSize", type: "number", default: "1.8", range: [0.5, 5, 0.1], description: "Size, passed in waveStyle." },
      { name: "particleReach", type: "number", default: "150", range: [0, 300, 5], description: "Reach, passed in waveStyle." },
      { name: "particleLife", type: "number", default: "2.19", range: [0.5, 6, 0.05], description: "Life, passed in waveStyle." },
    ],
    usage: `import { useState } from "react";
import { DistortionWave } from "@/components/ui/pixel/distortion-wave";

export default function Demo() {
  const [sent, setSent] = useState(false);

  return (
    <DistortionWave
      revealed={sent}
      revealedContent={<Receipt />}
      overlay={
        <button className="absolute inset-x-6 bottom-6" onClick={() => setSent(!sent)}>
          {sent ? "Done" : "Confirm"}
        </button>
      }
      className="w-[420px] rounded-3xl"
    >
      {/* both views need an opaque background */}
      <Review />
    </DistortionWave>
  );
}`,
    props: [
      {
        name: "children",
        type: "ReactNode",
        required: true,
        description: "The view that shows first. Give it an opaque background.",
      },
      {
        name: "revealedContent",
        type: "ReactNode",
        description:
          "The view the wave leaves behind. Without one, the wave passes over children and leaves them as they were.",
      },
      {
        name: "revealed",
        control: "none",
        type: "boolean",
        description:
          "Which view shows. Setting it to true sends the wave out; false collapses it back. Leave it out to drive the wave with ref.play().",
      },
      {
        name: "overlay",
        type: "ReactNode",
        description:
          "Content that stays above the wave, sharp and clickable, such as the button that starts it. Position its children absolutely.",
      },
      {
        name: "type",
        type: '"vertical" | "horizontal" | "center"',
        default: '"vertical"',
        options: ["vertical", "horizontal", "center"],
        description:
          "The shape of the front: up from a button, across from a side edge, or a ring from an avatar or icon.",
      },
      {
        name: "source",
        type: "Element | RefObject | { x, y, w, h }",
        description:
          "Where the wave opens. By default, the control that was just pressed.",
      },
      {
        name: "palette",
        type: '"colorful" | "green" | "ocean" | "sunset" | "mono" | string',
        options: ["colorful", "green", "ocean", "sunset", "mono"],
        description: "A named palette or one hex colour. By default, the type's own.",
      },
      {
        name: "waveStyle",
        type: "Partial<WaveStyle>",
        description:
          "Fine tuning over the type's defaults, such as travel, amplitude, blur, aberration and particleCount.",
      },
      {
        name: "onFinish",
        type: "(revealed: boolean) => void",
        description: "Called when a wave ends, with the view now showing.",
      },
      {
        name: "ref",
        type: "Ref<DistortionWaveHandle>",
        description:
          "Exposes play(), reverse(), reset() and prepare() to run the wave by hand.",
      },
      {
        name: "className",
        type: "string",
        description:
          "Classes applied to the wrapper. Give it a border radius; the wave follows it.",
      },
    ],
  },
  {
    name: "Theme Toggle",
    href: "/components/theme-toggle",
    primitive: true,
    released: "2026-11-05",
    category: "inputs",
    registry: "theme-toggle",
    description:
      "A toggle button that flips between light and dark mode with an expanding circular reveal.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/theme-toggle.tsx`,
    dependencies: [
      { name: "next-themes" },
      { name: "lucide-react" },
    ],
    interaction:
      "Click the button to switch themes. The sun and moon icons rotate into place and the new theme radiates outward across the screen. The pill rocks gently and turns lime and black in dark mode. Honors prefers-reduced-motion: the theme switches instantly without the expanding circle, and the pill stays still.",
    usage: `import { ThemeToggle } from "@/components/ui/pixel/theme-toggle";

export default function Demo() {
  return <ThemeToggle />;
}`,
    props: [
      {
        name: "className",
        type: "string",
        description: "Classes applied to the root button element.",
      },
      {
        name: "variant",
        type: '"icon" | "pill"',
        default: '"icon"',
        description: "A sun and moon icon button, or a two-tone capsule.",
      },
      {
        name: "onFeedback",
        type: '(event: "toggle") => void',
        description: "Called when the theme flips, for wiring sound or haptics.",
      },
    ],
  },
  {
    name: "OTP Input",
    href: "/components/otp-input",
    primitive: true,
    released: "2026-11-06",
    category: "inputs",
    registry: "otp-input",
    description:
      "A one-time code input that grows out of a button and settles into a verified badge.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/otp-input.tsx`,
    dependencies: [
      {
        name: "motion",
        icon: createElement(MotionIcon, { className: "h-4 w-4" }),
      },
      { name: "lucide-react" },
      { name: "react-use-measure" },
    ],
    interaction:
      "Click Enter code and the pill stretches into a row of slots. Type or paste your code: each digit rises into place and the outline follows the next empty slot. The full code collapses into a Verifying pill. A wrong code turns the slots red, shakes, and drops the digits so you can retry. A right one turns the pill green with a quick shine. Honors prefers-reduced-motion: states swap instantly without blur, shake or shine.",
    usage: `import { OtpInput } from "@/components/ui/pixel/otp-input";

export default function Demo() {
  return (
    <OtpInput
      onVerify={async (code) => {
        const res = await fetch("/api/verify", {
          method: "POST",
          body: JSON.stringify({ code }),
        });
        return res.ok;
      }}
    />
  );
}`,
    props: [
      {
        name: "onVerify",
        type: "(code: string) => boolean | Promise<boolean>",
        required: true,
        description:
          "Runs once every slot is filled. Return true to show Verified, or false to reject the code. A thrown error counts as false.",
      },
      {
        name: "length",
        type: "number",
        default: "6",
        range: [4, 8, 1],
        description: "How many digits the code has.",
      },
      {
        name: "label",
        type: "string",
        default: '"Enter code"',
        description: "Text of the button shown before the slots open.",
      },
      {
        name: "className",
        type: "string",
        description: "Classes applied to the root element.",
      },
    ],
  },
  {
    name: "Audio Chat Room",
    href: "/components/audio-chat-room",
    released: "2026-11-05",
    category: "display",
    registry: "audio-chat-room",
    description:
      "A voice chat pill that morphs into a card showing everyone in the room.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/audio-chat-room.tsx`,
    interaction:
      "Click the pill to open the room. The avatars glide out into a grid, the names fade in and anyone speaking gets a live level badge. Press Join now and your avatar pops into the grid, while the button turns into a mic toggle and a Leave button. Unmute and your own level badge shows while you speak. Close it with the X button or Escape. Honors prefers-reduced-motion: the layout snaps and content cross-fades, and the level bars stop moving.",
    props: [
      {
        name: "participants",
        type: "{ id: string; name: string; avatar?: string; speaking?: boolean }[]",
        required: true,
        description:
          "Who is in the room. The pill stacks the first 4 avatars and counts the rest. Without an avatar, initials show instead.",
      },
      {
        name: "title",
        type: "string",
        default: '"Voice chat"',
        description: "The heading of the open card.",
      },
      {
        name: "joinLabel",
        type: "string",
        default: '"Join now"',
        description: "Text of the join button.",
      },
      {
        name: "helperText",
        type: "string",
        default: '"Mic will be muted initially."',
        description: "Muted line under the join button, before you join.",
      },
      {
        name: "you",
        type: "{ id: string; name: string; avatar?: string; speaking?: boolean }",
        default: '{ id: "you", name: "You" }',
        description: "The avatar added to the grid when you join. Set speaking from your mic level to show your badge; it stays hidden while you are muted.",
      },
      {
        name: "joined",
        control: "none",
        type: "boolean",
        description: "Controls whether you are in the room yourself, with onJoin and onLeave. Without it, the buttons do.",
      },
      {
        name: "muted",
        type: "boolean",
        description: "Controls your mic yourself, with onMutedChange. Without it, the mic button does.",
      },
      {
        name: "defaultMuted",
        type: "boolean",
        default: "true",
        description: "Whether your mic starts muted on join. Leaving resets it.",
      },
      {
        name: "mutedText",
        type: "string",
        default: '"You\'re in. Your mic is muted."',
        description: "The line under the controls while you are muted.",
      },
      {
        name: "liveText",
        type: "string",
        default: '"You\'re live. Everyone can hear you."',
        description: "The line under the controls while your mic is on.",
      },
      {
        name: "onJoin",
        type: "() => void",
        description: "Runs when the join button is pressed.",
      },
      {
        name: "onLeave",
        type: "() => void",
        description: "Runs when the Leave button is pressed.",
      },
      {
        name: "onMutedChange",
        type: "(muted: boolean) => void",
        description: "Runs when the mic toggle is pressed.",
      },
      {
        name: "expanded",
        type: "boolean",
        description: "Controls the open state. Pair it with onExpandedChange.",
      },
      {
        name: "defaultExpanded",
        type: "boolean",
        default: "false",
        description: "Starts the room open when the state is not controlled.",
      },
      {
        name: "onExpandedChange",
        type: "(expanded: boolean) => void",
        description: "Runs when the room opens or closes.",
      },
    ],
    controls: [
      { name: "lenaSpeaking", type: "boolean", default: "true", description: "Lena talks in the demo." },
      { name: "raviSpeaking", type: "boolean", default: "true", description: "Ravi talks in the demo." },
      { name: "youSpeaking", type: "boolean", default: "true", description: "You talk in the demo." },
    ],
    usage: `import { AudioChatRoom } from "@/components/ui/pixel/audio-chat-room"

const people = [
  { id: "1", name: "Ana", avatar: "/ana.jpg", speaking: true },
  { id: "2", name: "Sam" },
]

export function Demo() {
  return <AudioChatRoom
      participants={people}
      onJoin={() => {}}
      onLeave={() => {}}
      onMutedChange={(muted) => {}}
    />
}`,
  },
  {
    name: "Comic Glitch Text",
    href: "/components/comic-glitch-text",
    primitive: true,
    released: "2026-11-13",
    category: "text",
    registry: "comic-glitch-text",
    description:
      "A paragraph that glitches in word by word through comic panels, torn color slices and print misregistration.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/comic-glitch-text.tsx`,
    interaction:
      "Words appear one after another. Each one flickers through a few frames first: stamped on a tilted comic panel with halftone dots, torn into offset color strips, or doubled in pink and cyan. It lands bold, then settles into plain text. Once the paragraph is in, a random word glitches again now and then. After about 4 seconds the words drop out in random order and the reveal starts over. Honors prefers-reduced-motion: words fade in one by one with no glitch frames, and the reveal plays once.",
    props: [
      {
        name: "children",
        type: "string",
        required: true,
        description: "The text to reveal. It wraps like a normal paragraph.",
      },
      {
        name: "stagger",
        type: "number",
        default: "3",
        range: [1, 10, 1],
        description: "Frames between one word and the next, at 24 frames a second.",
      },
      {
        name: "loop",
        type: "boolean",
        default: "true",
        options: ["true", "false"],
        description: "Scrambles the text out and plays the reveal again. Off, the text stays after the first reveal.",
      },
    ],
    controls: [{ name: "replay", type: "string", control: "action", options: ["Replay reveal"], description: "Plays the reveal again." }],
    usage: `import { ComicGlitchText } from "@/components/ui/pixel/comic-glitch-text"

export function Demo() {
  return (
    <ComicGlitchText className="max-w-md text-lg">
      With great power there must also come great responsibility.
    </ComicGlitchText>
  )
}`,
  },
  {
    name: "Dimension Hero",
    href: "/components/dimension-hero",
    released: "2026-11-15",
    category: "sections",
    registry: "dimension-hero",
    description:
      "A bold headline hero that turns into a black wireframe world of extruded letters as you scroll.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/dimension-hero.tsx`,
    dependencies: [{ name: "three" }],
    interaction:
      "On load each word starts as a small square or circle beside it, which grows in steps until the word pops in, small, then larger, then full size. The words land 0.12 seconds apart. At 1.1 seconds, tiles flicker open from the centre for 2 seconds, showing glimpses of a blue, colour-split world behind the page, while the headline rises toward the top and the tagline fades up under it. Scroll down on it and the headline peels off the page, letter by letter, sinking into depth while a crackling ring spreads from the centre and warps the page into black. Inside, the letters are solids with white edges, hanging in a wireframe room where grid lines, light streaks and specks keep rushing past. Move the pointer and the view swings around the letters, showing each one at a different depth. Keep scrolling to fly forward through them. Scroll back past the start, or press Escape, and the ring collapses while the letters fly back and flatten into the headline. Honors prefers-reduced-motion: the words and tagline appear without animation, the tiles are skipped, the 3D view switches in and out without the ring, nothing in it drifts, and it moves only with the pointer.",
    props: [
      {
        name: "headline",
        control: "text",
        type: "string",
        required: true,
        description: "The headline. Each word reveals on its own and becomes 3D letters in the 3D view.",
      },
      {
        name: "tagline",
        control: "text",
        type: "string",
        description: "The line under the headline. It also floats in the 3D view. Leave it out for a headline alone.",
      },
      {
        name: "headlineStyle",
        type: "CSSProperties",
        description: "Typography for the flat headline, such as a style from Text. The 3D letters keep their bold sans.",
      },
      {
        name: "taglineStyle",
        type: "CSSProperties",
        description: "Typography for the tagline.",
      },
      {
        name: "onFlyThrough",
        type: "() => void",
        description: "Called once when the reader scrolls on after flying to the far end of the 3D view, for handing off to the next section.",
      },
      {
        name: "className",
        type: "string",
        description: "Classes applied to the root. Give it a height; the headline scales to its width.",
      },
    ],
    controls: [{ name: "replay", type: "string", control: "action", options: ["Replay intro"], description: "Plays the intro again." }],
    usage: `import { DimensionHero } from "@/components/ui/pixel/dimension-hero"

export function Demo() {
  return (
    <DimensionHero
      headline="Draw outside the frame"
      tagline="Every flat page hides a little depth. Scroll to find it."
      className="h-[640px] w-full"
    />
  )
}`,
    credits: ["Inspired by the shopify.design hero"],
  },
  {
    name: "Tracked Butterfly Ascii",
    href: "/components/tracked-butterfly-ascii",
    released: "2026-11-13",
    category: "display",
    registry: "tracked-butterfly-ascii",
    description:
      "A butterfly drawn in WebGL as a fine grid of glowing cells, under a motion tracking overlay that marks points on its wings.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/tracked-butterfly-ascii.tsx`,
    interaction:
      "The butterfly hovers and slowly beats its wings. Its left wings are a sparse teal scan with cells that spark on and off; its right wings are solid, shading from blue to pink with a pale sheen drifting across. Twenty five markers ride the wings, some with live coordinates, and thin lines tie them to a lock box on the body. Move the pointer in and the box becomes a target that follows it: the lines swing over, nearby cells light up, and the butterfly leans toward it. Click and a bright ring spreads across the wings from that spot while the wings beat faster for a moment. Left alone, a ring pulses out from the lock every 3 seconds. Honors prefers-reduced-motion: the butterfly holds still with its wings open, nothing sparks or pulses, and the target and the glow under it still follow the pointer.",
    props: [
      {
        name: "className",
        type: "string",
        description: "Classes applied to the root. Give it a height; the butterfly scales to fit.",
      },
    ],
    usage: `import { TrackedButterflyAscii } from "@/components/ui/pixel/tracked-butterfly-ascii"

export function Demo() {
  return <TrackedButterflyAscii className="h-96 w-full rounded-2xl" />
}`,
    credits: ["Inspired by navedux on Threads"],
  },
  {
    name: "Gallery Corridor",
    href: "/components/gallery-corridor",
    released: "2026-11-13",
    category: "sections",
    registry: "gallery-corridor",
    description:
      "A portfolio hero that walks you down a bending wireframe corridor hung with glowing pieces of work.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/gallery-corridor.tsx`,
    dependencies: [
      { name: "three" },
      {
        name: "motion",
        icon: createElement(MotionIcon, { className: "h-4 w-4" }),
      },
    ],
    interaction:
      "On load the grid races down the corridor and each piece flickers on as the light reaches it. Scroll, drag or use the arrow keys to walk from one piece to the next; the view banks into the bends, leans toward the piece beside you and settles on the nearest one when you stop. Each piece tints the grid around it in its own colour, and the title, number and details change as you pass. Hover a piece to light its frame, click it or press Enter and it peels off the wall to face you while the corridor dims; click anywhere, press Escape or use Close to put it back, and the arrow keys flip between pieces while one is open. The index on the right jumps straight to any piece. Honors prefers-reduced-motion: the view never travels; it cross-fades from one stop to the next, one piece per swipe or key press, pieces open with a cross-fade instead of a peel, and the artwork holds still.",
    props: [
      {
        name: "items",
        type: "{ title: string; meta: string; color: string }[]",
        required: true,
        description:
          "The pieces, in walking order. color tints the artwork, its frame and the grid around it; the first 24 light the grid.",
      },
      {
        name: "className",
        type: "string",
        description: "Classes applied to the root. Give it a height; the corridor fills it.",
      },
    ],
    usage: `import { GalleryCorridor } from "@/components/ui/pixel/gallery-corridor"

const work = [
  { title: "Sunset, Extended", meta: "Live visuals · 2026", color: "#ff6a3d" },
  { title: "Weather for Indoors", meta: "LED ceiling · 2026", color: "#8b7bff" },
  { title: "Map of a Nap", meta: "Live data · 2025", color: "#46f0b4" },
]

export function Demo() {
  return <GalleryCorridor items={work} className="h-[640px] w-full" />
}`,
  },
  {
    name: "Spider Cursor",
    href: "/components/spider-cursor",
    released: "2026-11-10",
    category: "display",
    registry: "spider-cursor",
    description:
      "A scroll container whose cursor is a red spider mask that swings the page on a web line, webs up what you click, and hauls draggable items around on a thread.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/spider-cursor.tsx`,
    dependencies: [
      {
        name: "motion",
        icon: createElement(MotionIcon, { className: "h-4 w-4" }),
      },
    ],
    interaction:
      "Move the mouse inside and the pointer becomes the mask. Scroll and it shoots a web onto a spot further down the page, stretches, and pulls the page until that spot reaches it; scroll faster for a longer web, and keep scrolling to chain the next one. Click and the mask squishes while a web spins out from the spot, cycling between a net, a splat, and a loose spray. Click a button or link and one wide web lands over all of it. Hover text and the mask turns into a thin red line; press there to select text in a light red highlight, and no web is thrown. Hover a button or link and it shrinks to a small red dot. Press a draggable item and the mask grabs it with a web: the item trails behind, tilts as it swings, and reels in until it hangs just below the mask. Let go and it flies into the spot it lands in, or back home. Webs fade after 1.6 seconds, button covers after 2.6. Honors prefers-reduced-motion: scrolling stays native, webs appear fully drawn, and dragged items follow without lag.",
    usage: `import { SpiderCursor } from "@/components/ui/pixel/spider-cursor";

export default function Demo() {
  return (
    <SpiderCursor
      className="h-96"
      onWebDrop={(item, zone) => console.log(item.dataset.webDrag, zone?.dataset.webDrop)}
    >
      <div data-web-drop="inbox">
        <div data-web-drag="card-1">Drag me</div>
      </div>
      <div data-web-drop="done" />
    </SpiderCursor>
  );
}`,
    props: [
      {
        name: "onWebDrop",
        type: "(item: HTMLElement, zone: HTMLElement | null) => void",
        description:
          "Runs when a dragged item is released. Mark draggable items with data-web-drag set to a unique id and drop zones with data-web-drop. The zone is null when the item lands outside one.",
      },
      {
        name: "className",
        type: "string",
        description: "Classes applied to the root. Give it a height; the content scrolls inside it.",
      },
    ],
  },
  {
    name: "Pull to Refresh",
    href: "/components/pull-to-refresh",
    released: "2026-11-09",
    category: "feedback",
    registry: "pull-to-refresh",
    description:
      "A pull-to-refresh container with a masked pixel hero who climbs into the gap and holds up the page.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/pull-to-refresh.tsx`,
    dependencies: [
      {
        name: "motion",
        icon: createElement(MotionIcon, { className: "h-4 w-4" }),
      },
    ],
    interaction:
      "Drag the content down from the top, or scroll up while it is already at the top. A masked pixel hero's hands appear on the edge, then he leaps up and grabs the ceiling, hangs for a moment, and drops onto the page. Let go, or pause your scroll, and the page rises: he pushes back against the ceiling while it refreshes, then gets squashed flat as the gap closes. Let go before he jumps and the page just springs back. Honors prefers-reduced-motion: poses swap instantly without the shake or dust.",
    usage: `import { PullToRefresh } from "@/components/ui/pixel/pull-to-refresh";

export default function Demo() {
  return (
    <PullToRefresh className="h-96" onRefresh={() => fetch("/api/feed")}>
      {/* your scrollable content */}
    </PullToRefresh>
  );
}`,
    props: [
      {
        name: "onRefresh",
        type: "() => void | Promise<void>",
        description:
          "Runs when you let go after the hero jumps. The page stays open until it settles, for at least 1.1 seconds.",
      },
      {
        name: "className",
        type: "string",
        description: "Classes applied to the root. Give it a height; the content scrolls inside it.",
      },
    ],
  },
  {
    name: "Toast",
    href: "/components/toast",
    released: "2026-11-05",
    category: "feedback",
    registry: "toast",
    description:
      "A toast notification whose status lands with a rippling pulse and whose text morphs word by word.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/toast.tsx`,
    dependencies: [
      {
        name: "motion",
        icon: createElement(MotionIcon, { className: "h-4 w-4" }),
      },
      { name: "lucide-react" },
    ],
    interaction:
      "Toasts stack in a corner and fan out when you hover them. When a toast lands on success, error, warning or info, its badge pops and a ripple washes across the card and its text. Updating a toast in place morphs its words into the new message. Hover it to show the close button. Honors prefers-reduced-motion.",
    props: [
      {
        name: "toast(title, options)",
        type: "(title: ReactNode, options?: ToastOptions) => string | number",
        description:
          "Shows a plain toast and returns its id. toast.success, toast.error, toast.warning, toast.info and toast.loading take the same arguments and add a status badge.",
      },
      {
        name: "toast.promise",
        type: "(task: Promise<T> | (() => Promise<T>), messages, options?) => Promise<T>",
        description:
          "Shows messages.loading until the task settles, then swaps to messages.success or messages.error in the same toast. Either can be a function of the result.",
      },
      {
        name: "description",
        type: "ReactNode",
        description:
          "Muted text under the title. A line break in a string starts a new line.",
      },
      {
        name: "icon",
        type: "ReactNode",
        description:
          "Fills the round tile the status badge sits on. Defaults to a bell.",
      },
      {
        name: "action",
        type: "{ label: string; onClick: () => void }",
        description:
          "A button on the right. Clicking it runs onClick and closes the toast.",
      },
      {
        name: "duration",
        range: [1000, 10000, 500],
        type: "number",
        default: "5000",
        description:
          "Milliseconds before the toast closes. Loading toasts stay until updated or dismissed.",
      },
      {
        name: "id",
        type: "string | number",
        description:
          "Reuse an id to update a toast that is already showing instead of adding a new one. String text morphs into the new message.",
      },
      {
        name: "dismissible",
        type: "boolean",
        default: "true",
        description: "Shows the close button on hover.",
      },
      {
        name: "position",
        type: '"top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right"',
        default: '"bottom-right"',
        description:
          "On Toaster, where the stack sits. Up to 3 toasts show at once. Dark mode follows your .dark class.",
      },
      {
        name: "gap",
        range: [4, 32, 2],
        type: "number",
        default: "12",
        description: "On Toaster, the space in pixels between expanded toasts.",
      },
    ],
    controls: [{ name: "trigger", type: "string", control: "action", options: ["Deploy", "Deploy fails", "Success", "Error", "Warning", "Info", "Promise", "Undo"], description: "Fires a demo toast." }],
    usage: `"use client"

import { Toaster, toast } from "@/components/ui/pixel/toast"

const save = () => fetch("/api/save", { method: "POST" })

// mount Toaster once, in your root layout
export function Demo() {
  return (
    <>
      <button
        onClick={() =>
          toast.promise(save(), {
            loading: "Saving",
            success: "Saved",
            error: "Couldn't save",
          })
        }
      >
        Save
      </button>
      <Toaster />
    </>
  )
}`,
  },
  {
    name: "Referral Modal",
    href: "/components/referral-modal",
    released: "2026-12-10",
    category: "modals",
    registry: "referral-modal",
    sound: { copy: "copy", close: "close" },
    description: "A share card for a freshly made invite, with the invite as a ticket on a live background and a link to copy.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/referral-modal.tsx`,
    interaction:
      "The ticket rises out of the background when the card opens, notched where its stub tears off. Copy puts the link on your clipboard and the button turns to Copied for a moment. The round button in the corner closes it. Pick the background, and turn sound on or off, from the controls. Honors prefers-reduced-motion.",
    props: [
      { name: "title", type: "ReactNode", required: true, description: "The headline under the background." },
      { name: "description", type: "ReactNode", description: "A short caption under the headline." },
      { name: "link", type: "string", required: true, description: "The link shown in the field and copied by Copy." },
      { name: "preview", type: "ReactNode", description: "What you are sharing, shown as the main part of a ticket over the background." },
      { name: "stub", type: "ReactNode", description: "The tear-off part under a dashed line, such as seats or a code. Without it, the ticket has no notches." },
      { name: "background", type: "ReactNode", default: "<RisingGlow />", description: "Any background, drawn behind the preview. Pass null for a plain one." },
      { name: "action", type: "ReactNode", description: "The call to action at the bottom, usually a button." },
      { name: "onClose", type: "() => void", description: "Runs when the close button is pressed. Without it, there is no close button." },
      { name: "onFeedback", type: '(event: "copy" | "close") => void', description: "Called when the link is copied or the card is closed, for wiring sound or haptics." },
      { name: "className", type: "string", description: "Merged onto the root element." },
    ],
    controls: [{ name: "background", type: "string", options: [...PRICING_BACKGROUNDS], description: "The background drawn behind the demo." }],
    usage: `import { Eye } from "lucide-react"
import { ReferralModal } from "@/components/ui/pixel/referral-modal"
import { Button } from "@/components/ui/pixel/button"

export function Demo({ onClose }: { onClose: () => void }) {
  return (
    <ReferralModal
      title="Your invite is ready"
      description="Share it with your guests to collect their replies."
      link="https://example.com/i/K9X2"
      preview={<div className="p-4 text-sm font-medium">Supper Club</div>}
      stub={<div className="p-3 font-mono text-xs">Admit 2</div>}
      action={<Button block><Eye /> View invite</Button>}
      onClose={onClose}
    />
  )
}`,
  },
  {
    name: "Referral Reward Modal",
    href: "/components/referral-reward-modal",
    released: "2026-12-10",
    category: "modals",
    pro: true,
    registry: "referral-reward-modal",
    sound: { copy: "copy", add: "click", remove: "delete", send: "click", sent: "success", join: "pop", claim: "click", claimed: "success", error: "error" },
    description: "A referral pass that fills a notch for every friend who joins, then turns into a button to claim the reward.",
    dependencies: [{ name: "lucide-react" }, { name: "motion" }],
    interaction:
      "Copy your link, or type emails and press Enter, comma or space to turn each into a chip; pasting a list works too. Bad or already invited emails show struck through with the reason below. Send invites goes to Sending, then Sent, and the friends slide into the list. When a friend joins, their face flies from the list up into the next notch and their row turns to Joined. Once every notch is full, the track turns into the Claim button. Pick the background behind the pass, and turn sound on or off, from the controls. Honors prefers-reduced-motion.",
    props: [
      { name: "link", type: "string", required: true, description: "Your personal invite link, shown on the pass with a Copy button." },
      {
        name: "friends",
        type: "ReferralRewardFriend[]",
        required: true,
        description: 'Everyone you invited, newest first. Each has an id, email, optional name, and a status of "invited" or "joined".',
      },
      { name: "goal", range: [1, 5, 1], type: "number", required: true, description: "How many friends must join to unlock the reward. One notch each." },
      { name: "reward", type: "string", required: true, description: 'What you get, such as "a free month of Pro".' },
      { name: "offer", type: "string", description: "A line under the link saying what your friends get." },
      { name: "background", type: "ReactNode", description: "Any background, drawn behind the pass under a tint of your primary color. The pass is a flat primary color without it." },
      {
        name: "onFeedback",
        type: '(event: "copy" | "add" | "remove" | "send" | "sent" | "join" | "claim" | "claimed" | "error") => void',
        description: "Called at each moment worth hearing, such as a chip added, invites sent or a friend landing in a notch, for wiring sound or haptics.",
      },
      { name: "claimed", control: "none", type: "boolean", description: "Marks the reward claimed. Without it, the pass tracks this itself after onClaim resolves." },
      {
        name: "onInvite",
        type: "(emails: string[]) => Promise<unknown> | void",
        required: true,
        description: "Sends the invites. Throw an Error and its message shows under the field; the chips stay.",
      },
      { name: "onClaim", type: "() => Promise<unknown> | void", required: true, description: "Gives the reward. Throw an Error and its message shows under the button." },
      { name: "className", type: "string", description: "Merged onto the root element." },
    ],
    controls: [{ name: "background", type: "string", options: [...PRICING_BACKGROUNDS], description: "The background drawn behind the demo." }],
    usage: `import { ReferralRewardModal, type ReferralRewardFriend } from "@/components/ui/pixel/referral-reward-modal"

export function Invite({ friends }: { friends: ReferralRewardFriend[] }) {
  return (
    <ReferralRewardModal
      link="https://example.com/r/ada"
      friends={friends}
      goal={3}
      reward="a free month of Pro"
      offer="Friends get 20% off their first year."
      onInvite={(emails) => fetch("/api/invites", { method: "POST", body: JSON.stringify(emails) })}
      onClaim={() => fetch("/api/rewards/claim", { method: "POST" })}
    />
  )
}`,
  },
  {
    name: "Pricing Section",
    href: "/components/pricing-section",
    released: "2026-12-10",
    category: "sections",
    registry: "pricing-section",
    description: "A headline and caption over plan cards, each with a price, a call to action and features on a live background.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/pricing-section.tsx`,
    interaction:
      "The background moves behind the plan name and price, then fades out above the feature list. Without a background, a hairline splits the card instead. Pick the background and the halo palette from the controls.",
    props: [
      { name: "PricingSection title", type: "ReactNode", description: "The serif headline above the cards." },
      { name: "PricingSection description", type: "ReactNode", description: "A caption under the headline." },
      { name: "PricingSection children", type: "ReactNode", description: "The plan cards. They wrap onto new rows on narrow screens." },
      { name: "title", type: "ReactNode", required: true, description: "The plan name." },
      { name: "price", type: "ReactNode", required: true, description: "The large price." },
      { name: "period", type: "ReactNode", description: "Small text beside the price, such as the billing period." },
      { name: "action", type: "ReactNode", description: "The call to action under the price, usually a button." },
      { name: "features", type: "{ label: ReactNode; icon?: ReactNode }[]", description: "The feature list. Items without an icon get a check." },
      { name: "footer", type: "ReactNode", description: "A quiet caption at the bottom of the card." },
      { name: "background", type: "ReactNode", default: "<RisingGlow />", description: "Any background, drawn behind the top of the card. Pass null for none." },
      { name: "halo", type: '"dusk" | "ocean" | "ember" | "aurora"', options: ["dusk", "ocean", "ember", "aurora"], description: "Fills the title with a halo text gradient. Plain by default." },
      { name: "children", type: "ReactNode", description: "Extra content between the features and the footer." },
      { name: "className", type: "string", description: "Merged onto the root element." },
    ],
    controls: [{ name: "background", type: "string", options: [...PRICING_BACKGROUNDS], description: "The background drawn behind the demo." }],
    usage: `import { Video } from "lucide-react"
import { PricingCard, PricingSection } from "@/components/ui/pixel/pricing-section"
import { Button } from "@/components/ui/pixel/button"

export function Demo() {
  return (
    <PricingSection title="Plans for every team" description="Pick the plan that fits.">
      <PricingCard
        title="Plus"
        price="$15"
        period="per editor / month"
        action={<Button block>Get started</Button>}
        features={[{ label: "10 videos / month", icon: <Video /> }, { label: "Smart prompt ideas" }]}
        footer="Need higher limits?"
      />
    </PricingSection>
  )
}`,
  },
  {
    name: "Visibility Toggle",
    href: "/components/visibility-toggle",
    released: "2026-12-23",
    category: "inputs",
    registry: "visibility-toggle",
    description: "A pill that shows who can see something, rolling between modes on a drum.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/visibility-toggle.tsx`,
    interaction:
      "Tap the pill to roll to the next mode, or hold Shift to roll back. Drag it up or down, or scroll over it, to spin through the modes. Hover and the names above and below peek out. The pill stretches to fit each name and takes on its colour. Each icon tells a short story as it arrives: the lock snaps shut, a teammate steps in, the link halves click together, the globe spins. The arrow keys roll it too. Honors prefers-reduced-motion: modes swap without rolling and the icons stay still.",
    props: [
      {
        name: "defaultValue",
        type: '"private" | "team" | "link" | "public" | string',
        default: '"private"',
        options: ["private", "team", "link", "public"],
        description: "The mode it starts on. Defaults to the first option.",
      },
      {
        name: "value",
        type: "string",
        control: "none",
        description: "Controls the mode yourself. Changes from outside roll the short way round.",
      },
      {
        name: "onChange",
        type: "(value: string) => void",
        description: "Called with the new mode each time the pill lands on one.",
      },
      {
        name: "options",
        type: "(Visibility | { value: string; label?: string; color?: string; hint?: string; icon?: ReactNode })[]",
        control: "none",
        default: '["private", "team", "link", "public"]',
        description: "The modes, in order. The four built-in ones bring their own label, colour, hint and animated icon; any other value needs an icon of yours. The hint is read to screen readers.",
      },
      {
        name: "size",
        type: '"sm" | "md" | "lg"',
        default: '"md"',
        options: ["sm", "md", "lg"],
        description: "The pill is 28, 36 or 44 pixels tall.",
      },
      {
        name: "wheel",
        type: "boolean",
        default: "true",
        description: "Rolls through the modes with the mouse wheel or trackpad while the pointer is over the pill.",
      },
      {
        name: "disabled",
        type: "boolean",
        default: "false",
        description: "Locks the pill on its current mode.",
      },
      { name: "className", type: "string", description: "Merged onto the pill." },
    ],
    usage: `import { VisibilityToggle } from "@/components/ui/pixel/visibility-toggle"

export function ShareRow() {
  return <VisibilityToggle defaultValue="team" onChange={(value) => console.log(value)} />
}`,
  },
  {
    name: "Member Selector",
    href: "/components/member-selector",
    released: "2026-11-05",
    category: "inputs",
    registry: "member-selector",
    description:
      "An avatar row for picking people, with a searchable dropdown to add more.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/member-selector.tsx`,
    interaction:
      "Tap an avatar to select or deselect it; selected people glide to the front and unselected ones fade to grayscale with a small plus badge. Tap Add and the circle morphs into a card with a search field; type to filter by name or email, use the arrow keys and Enter, or click anyone to toggle them. A hairline scrollbar shows only while you scroll. When the row is full, avatars pushed out shrink away as new ones pop in. Press Escape, the esc key in the field, or click outside to fold the card back. Honors prefers-reduced-motion.",
    props: [
      {
        name: "members",
        type: "Member[]",
        required: true,
        description:
          "Everyone who can be picked. Each member has an id and name, plus an optional email and avatar url; without an avatar, initials show instead.",
      },
      {
        name: "selected",
        type: "string[]",
        required: true,
        description: "Ids of the selected members.",
      },
      {
        name: "onChange",
        type: "(selected: string[]) => void",
        required: true,
        description: "Called with the new list of ids when someone is toggled.",
      },
      {
        name: "max",
        type: "number",
        description:
          "Most members that can be selected. Extra picks are ignored. Unlimited by default.",
      },
      {
        name: "maxVisible",
        range: [3, 5, 1],
        type: "number",
        default: "5",
        description:
          "How many avatars show in the row. Selected members fill it first.",
      },
      {
        name: "label",
        type: "string",
        description: "Small uppercase heading above the row.",
      },
    ],
    controls: [{ name: "selection", type: "string", control: "action", options: ["Select all", "Clear"], description: "Selects everyone or no one in the demo." }],
    usage: `"use client"

import { useState } from "react"
import { MemberSelector, type Member } from "@/components/ui/pixel/member-selector"

const members: Member[] = [
  {
    id: "1",
    name: "Yuki Tanaka",
    email: "yuki@company.com",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=160&h=160&fit=crop&crop=faces",
  },
  {
    id: "2",
    name: "Matt Cooper",
    email: "matt@company.com",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&h=160&fit=crop&crop=faces",
  },
  {
    id: "3",
    name: "Sofia Martinez",
    email: "sofia@company.com",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&h=160&fit=crop&crop=faces",
  },
]

export function Demo() {
  const [selected, setSelected] = useState(["1"])

  return (
    <MemberSelector
      members={members}
      selected={selected}
      onChange={setSelected}
      label="Participants"
    />
  )
}`,
  },
  {
    name: "Workflow Canvas",
    href: "/components/workflow-canvas",
    released: "2026-12-22",
    category: "flow",
    registry: "workflow-canvas",
    description:
      "A canvas that lays out an automation as a tree of trigger, logic and action steps.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/workflow-canvas.tsx`,
    interaction:
      "Drag the background or scroll to pan, and flick it to let it glide; pinch or hold Ctrl and scroll to zoom around the cursor. Double-click a step to zoom to it, or the background to fit everything. Drag a step to move it: it lifts and tilts with your motion, the connectors follow, and it settles onto an 8px grid when you let go. Hover or click a step to light its path back to the trigger. Press Test run and a light sweeps around each step's border before it checks off, then a glowing dot fills the connector to the next step while branches not taken fade out; a summary shows how many steps passed and how long it took. With a step focused, the arrow keys move between steps and Shift with an arrow nudges it. Honors prefers-reduced-motion.",
    props: [
      {
        name: "nodes",
        type: "WorkflowNode[]",
        required: true,
        description:
          "The steps. Each has an id, a type, a title and an optional group, detail, icon and tone; give a parent id to hang it below another step and a branch to label that connector. Yes and No labels turn green and red.",
      },
      {
        name: "path",
        type: "string[]",
        description:
          "Ids of the steps a test run passes through, in order. Follows the first child of each step by default.",
      },
      {
        name: "onSelect",
        type: "(id: string | null) => void",
        description: "Called with the selected step's id, or null when the selection clears.",
      },
    ],
    usage: `import { Funnel, Mail, UserRound } from "lucide-react"
import { WorkflowCanvas, type WorkflowNode } from "@/components/ui/pixel/workflow-canvas"

const nodes: WorkflowNode[] = [
  { id: "signup", type: "Trigger", group: "User activity", title: "User registered", icon: <UserRound />, tone: "blue" },
  { id: "filter", parent: "signup", type: "Logic", title: "Filter", detail: "User tag = VIP", icon: <Funnel />, tone: "violet" },
  { id: "welcome", parent: "filter", branch: "No", type: "Action", title: "Send email", detail: "Template = Welcome", icon: <Mail />, tone: "orange" },
  { id: "vip", parent: "filter", branch: "Yes", type: "Action", title: "Send email", detail: "Template = VIP", icon: <Mail />, tone: "orange" },
]

export function Demo() {
  return <WorkflowCanvas nodes={nodes} path={["signup", "filter", "vip"]} />
}`,
  },
  {
    name: "Swarm Reveal",
    href: "/components/swarm-reveal",
    released: "2026-11-07",
    category: "display",
    registry: "swarm-reveal",
    description:
      "A wrapper that has a swarm of cursors build your page in front of the visitor when it loads.",
    source: `${REGISTRY_HOMEPAGE}/blob/main/components/ui/swarm-reveal.tsx`,
    interaction:
      "Colored cursors stream in from every side while the screen turns into a design canvas. Each cursor claims an element, drags a selection box over it, and builds it: text types in line by line, images paint over a grey placeholder, and cards are carried in from the edge. Once the screen is built the cursors fly away. Scroll to a part that is not built yet and they come back to build it. Honors prefers-reduced-motion.",
    props: [
      {
        name: "cursors",
        options: ["8", "16", "24", "40"],
        type: "number",
        default: "24",
        description:
          "How many cursors build the page at once.",
      },
      {
        name: "variant",
        type: '"color" | "mono"',
        default: '"color"',
        options: ["color", "mono"],
        description:
          "Color gives every cursor its own bright hue. Mono uses greys only.",
      },
      {
        name: "status",
        type: "boolean",
        default: "true",
        description:
          "Shows a pill at the bottom with how many cursors are building and how far along the page is.",
      },
      {
        name: "data-swarm",
        control: "none",
        type: '"" | "text" | "image" | "carry"',
        description:
          "Put it on any child to have a cursor build it. Leave it empty to pop the element in; images, videos and svgs paint in by default.",
      },
    ],
    controls: [{ name: "replay", type: "string", control: "action", options: ["Replay reveal"], description: "Plays the reveal again." }],
    usage: `import { SwarmReveal } from "@/components/ui/pixel/swarm-reveal"

export function Demo() {
  return (
    <SwarmReveal className="flex flex-col gap-4 p-8">
      <img data-swarm src="/banner.png" alt="" className="rounded-xl" />
      <h1 data-swarm className="text-2xl font-semibold">Mira Okafor</h1>
      <p data-swarm="text">I build playful interfaces that feel alive.</p>
      <article data-swarm="carry" className="rounded-xl border p-4">Tidepool</article>
    </SwarmReveal>
  )
}`,
  },
];

export type PackageManager = "npm" | "pnpm" | "yarn" | "bun";

const PM_EXECUTORS: Record<PackageManager, string> = {
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn dlx",
  bun: "bunx --bun",
};

export const PACKAGE_MANAGERS = Object.keys(PM_EXECUTORS) as PackageManager[];

export function installCommand(
  item: Pick<ComponentItem, "registry" | "pro">,
  pm: PackageManager = "npm",
): string | null {
  if (!item.registry) return null;
  // @latest matters: npx otherwise picks a stale local shadcn, and github registries need 4.16+
  const registry = item.pro ? PRO_REGISTRY : REGISTRY_REPO;
  return `${PM_EXECUTORS[pm]} shadcn@latest add ${registry}/${item.registry}`;
}

export type ComponentSection = {
  id: string;
  label: string;
  items: ComponentItem[];
};

const NEW_FOR_DAYS = 30;

// shortcut: measured from the last deploy, so labels age out on the next deploy after 30 days
export const isNew = (item: ComponentItem) =>
  Number(process.env.BUILD_TIME) - Date.parse(item.released) < NEW_FOR_DAYS * 86_400_000;

export const galleryComponents = components.filter((c) => c.href.startsWith("/components/") && !c.primitive);

export const allPrimitives = [...primitives, ...components.filter((c) => c.primitive)];

// everything the /components page lists
export const listedComponents = [...galleryComponents, ...allPrimitives];

// iso dates compare as strings, and the sort is stable so same day keeps list order
export const latest = [...components].sort((a, b) =>
  b.released.localeCompare(a.released),
);

// gallery sections: New repeats its members so they still appear under their own category
export const gallerySections: ComponentSection[] = [
  {
    id: "new",
    label: "New releases",
    items: latest.filter((c) => isNew(c) && galleryComponents.includes(c)),
  },
  ...CATEGORY_ORDER.map((id) => ({
    id,
    label: CATEGORY_LABELS[id],
    items: galleryComponents.filter((c) => c.category === id),
  })),
].filter((section) => section.items.length > 0);

// ids are prefixed because both halves of /components have inputs, display and feedback
export const primitiveSections: ComponentSection[] = CATEGORY_ORDER.map((id) => ({
  id: `primitives-${id}`,
  label: CATEGORY_LABELS[id],
  items: allPrimitives.filter((c) => c.category === id),
})).filter((section) => section.items.length > 0);

// every page that renders in the docs shell: components, primitives, illustrations, backgrounds and charts
export const docsItems = [...components, ...primitives, ...illustrations, ...backgrounds, ...charts];

export function activeComponent(pathname: string): ComponentItem | undefined {
  return docsItems.find((c) => c.href === pathname);
}

export function registryComponent(name: string): ComponentItem | undefined {
  return docsItems.find((c) => c.registry === name);
}

export function swatchProp(item?: ComponentItem): ComponentProp | undefined {
  return item?.props?.find((p) => p.control === "swatch" && p.optionColors);
}

export function cleanDefault(prop?: ComponentProp): string | undefined {
  return prop?.default?.replace(/^["']|["']$/g, "");
}

export function propChoices(prop: ComponentProp): string[] | undefined {
  if (prop.control || prop.range) return undefined;
  if (prop.type === "boolean") return ["on", "off"];
  if (prop.options) return prop.options;
  const words = prop.type.split("|").map((w) => w.trim());
  if (words.length > 1 && words.every((w) => /^"[^"]*"$/.test(w))) return words.map((w) => w.slice(1, -1));
  return undefined;
}

export function sidebarProps(item?: ComponentItem): ComponentProp[] {
  const all = [...(item?.props ?? []), ...(item?.controls ?? [])];
  // a controlled prop with a default* twin is driven through the twin, so the demo keeps its own state
  const twinned = (p: ComponentProp) => all.some((q) => q.name === `default${p.name[0].toUpperCase()}${p.name.slice(1)}`);
  return all.filter((p) => !twinned(p) && (propChoices(p) || p.range || p.control === "text" || p.control === "action"));
}

export function propFallback(prop: ComponentProp, choices = propChoices(prop) ?? []): string {
  const value = cleanDefault(prop);
  if (prop.type === "boolean") return value === "true" ? "on" : "off";
  if (prop.range) return value ?? String(prop.range[0]);
  if (prop.control) return value ?? "";
  return value !== undefined && choices.includes(value) ? value : choices[0];
}

export function propValue(prop: ComponentProp, raw: string): unknown {
  if (prop.type === "boolean") return raw === "on";
  if (prop.type === "number" || /^[\d\s|.]+$/.test(prop.type)) return Number(raw);
  if (prop.control === "text") return raw || undefined;
  return raw;
}
