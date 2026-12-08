import type { Interaction } from "@/lib/design/interaction";
import { build, createNode, uid, type Node } from "@/lib/design/node";
import type { Value } from "@/lib/design/registry";

export const linkTo = (to: string, trigger: string, transition: Interaction["transition"], delay = 0): Interaction => ({
  id: uid(),
  trigger,
  to,
  transition,
  duration: transition === "fly-through" ? 1000 : 600,
  easing: "ease-in-out",
  delay,
});

type Props = Record<string, Value>;

const page = (name: string, path: string, slots: Partial<Record<"background" | "blocks" | "items", Node[]>> = {}) =>
  createNode("page", { props: { name, path }, slots: { background: [], blocks: [], items: [], ...slots } });

const site = (props: Props, pages: Node[]) => createNode("template", { props, slots: { pages, components: [] } });

// a node with its sounds and interactions
const el = (kind: string, props: Props = {}, extra: Partial<Pick<Node, "sounds" | "links">> = {}): Node => ({
  ...build(kind, props),
  ...extra,
});

const frame = (props: Props, items: Node[]) =>
  createNode("frame", { props: { gap: 0, padX: 0, padY: 0, ...props }, slots: { background: [], items } });
const row = (props: Props, items: Node[]) => frame({ direction: "row", align: "center", gap: 8, ...props }, items);

const words = (content: string, props: Props = {}) => el("paragraph", { content, ...props });
const note = (content: string) => words(content, { size: "xs", tone: "muted" });

// app screens swap in place, and scrolling a list must never lead back
const open = (to: Node): Interaction => ({ ...linkTo(to.id, "press", "instant"), oneWay: true });
const overlay = (to: Node): Interaction => ({ ...linkTo(to.id, "press", "dissolve"), action: "overlay" });
const close = (): Interaction => ({ ...linkTo("", "press", "dissolve"), action: "close" });

const pressed = (sound: string, ...links: Interaction[]) => ({ sounds: { press: sound }, links });

const tile = (icon: string, label: string, tone = "plain", links: Interaction[] = [], sound = "tap") =>
  el("icon-tile", { icon, label, tone }, pressed(sound, ...links));

const folding = { sounds: { open: "expand", close: "collapse" } };
const group = (title: string, items: Node[], props: Props = {}) => ({
  ...el("disclosure", { title, ...props }, folding),
  slots: { items },
});

type Mail = {
  name: string;
  address: string;
  subject: string;
  preview: string;
  time: string;
  date: string;
  body: string[];
  files?: [string, string][];
  pinned?: boolean;
};

const mail = (name: string, subject: string, preview: string, time: string, body: string[], more: Partial<Mail> = {}): Mail => ({
  name,
  subject,
  preview,
  time,
  body: ["Hi Aman,", ...body, "Best regards,", name.split(" ")[0]],
  address: `${name.split(" ")[0].toLowerCase()}@acme.co`,
  date: "13 Dec",
  ...more,
});

const PINNED = mail("Elvia Atkins", "Surprise Birthday Planning", "We have some plans for to celebrate...", "8:31 AM", [
  "We have some plans to celebrate Lewis on Friday. Keep it quiet until then.",
  "Can you bring the candles?",
], { pinned: true });
const APPROVAL = mail("Julley Miller", "Quality Approval", "Can you give the approval on this project...", "10 min ago", [
  "Can you give the approval on this project this afternoon?",
  "The final checks all passed. Only your sign off is missing.",
], { files: [["Checklist.pdf", "640 KB"]] });
const YOGA = mail("Daisy Philips", "Yoga Workshop", "Hey Aman, are you ready for the todays yoga...", "1 hour ago", [
  "Are you ready for today's yoga workshop? We start at six on the roof.",
]);
const BRAND = mail("Joseph Brown", "Client's Branding Summary", "Hi Aman! Please take a look at this client's bra...", "2 hours ago", [
  "I hope you're doing well.",
  "I'm sharing a brief summary of the new client's branding guidelines for your review. The objective is to ensure clarity and alignment before we move forward with the project.",
  "Please find three documents attached to this email:",
  "1. Brand Overview & Vision",
  "2. Visual Identity Guidelines",
  "3. Tone of Voice & Usage Rules",
  "Let me know if you have any questions. Looking forward to your feedback.",
], { files: [["Documents.pdf", "2.8 MB"], ["Reference.jpg", "156 KB"], ["Guide.png", "12.6 MB"]] });
const MEETING = mail("Amanda Brady", "Meeting Reminder: 3 PM Today", "Hey Aman! today we have a meeting with clien...", "12, Dec", [
  "A quick reminder that we meet the client at 3 PM.",
]);
const PAYMENT = mail("Mark Holland", "Payment Done!", "Hello Aman! the 50% upfront payment is done...", "12, Dec", [
  "The 50% upfront payment is done. The invoice and a screenshot are attached.",
], { files: [["Invoice.pdf", "220 KB"], ["Screenshot.jpg", "310 KB"]] });
const SUPPORT = mail("Uber Support", "Your Query is resolved", "Thank you for contacting Uber Priority Suppor...", "12, Dec", [
  "Thank you for contacting priority support. Your query is now resolved.",
]);
const WALTER = mail("Walter White", "Say My Name!", "I'm the one who made that product so you ha...", "12, Dec", [
  "I made that product, so you have to run the changes past me first.",
]);

const ME = "aman@acme.co";
const sent = (to: string, subject: string, preview: string, time: string, body: string): Mail => ({
  name: to,
  address: `${to.split(" ")[0].toLowerCase()}@acme.co`,
  subject,
  preview,
  time,
  date: time,
  body: [`Hi ${to.split(" ")[0]},`, body, "Thanks,", "Aman"],
});
const SENT = [
  sent("Joseph Brown", "Re: Client's Branding Summary", "Looks great, one note on the tone of voice...", "Yesterday", "Looks great. One note on the tone of voice page, let's talk tomorrow."),
  sent("Julley Miller", "Release plan", "Here is the plan for next week...", "11, Dec", "Here is the plan for next week. Tell me if any date does not work."),
];
const DRAFTS = [
  sent("Lewis Heliton", "Offsite agenda", "Draft: morning workshops, then...", "10, Dec", "Morning workshops, then a long lunch, then planning."),
];

// an attachment chip per file, with the rest counted
const chips = (m: Mail) =>
  m.files ? [...m.files.slice(0, 2).map(([name]) => name), ...(m.files.length > 2 ? [`+${m.files.length - 2}`] : [])].join("\n") : "";

type Folder = "Inbox" | "Sent" | "Drafts";
type Screens = { inbox: Node; approval: Node; payment: Node; sent: Node; drafts: Node; compose: Node; upgrade: Node };

const rail = (s: Screens) =>
  frame({ width: 64, align: "center", gap: 12, padY: 16, border: "right", hideOn: "phone" }, [
    tile("LayoutGrid", "Home", "dark", [open(s.inbox)]),
    tile("Mail", "Mail", "violet", [open(s.inbox)]),
    tile("Workflow", "Automations", "sky"),
    tile("SquareSlash", "Snippets", "amber"),
    tile("Plus", "Add an app", "neutral"),
  ]);

const sidebar = (s: Screens, folder: Folder) => {
  const nav = (label: string, icon: string, to?: Node, props: Props = {}) =>
    el("nav-item", { label, icon, active: label === folder, ...props }, pressed("tab", ...(to ? [open(to)] : [])));
  return frame({ width: 232, gap: 10, padX: 12, padY: 12, border: "right", hideOn: "phone" }, [
    el("list-item", { name: "Aman Ansari", subtitle: ME, preview: "", meta: "", trailing: "EllipsisVertical" }, pressed("menu")),
    el("search-field", { placeholder: "Search", shortcut: "⌘K" }),
    el("button", { label: "Compose email", icon: "Pen", block: true }, pressed("open", overlay(s.compose))),
    frame({ grow: true, scroll: true, gap: 2 }, [
      note("General"),
      nav("Inbox", "Inbox", s.inbox),
      nav("Sent", "Send", s.sent),
      nav("Drafts", "FilePen", s.drafts),
      nav("AI features", "Sparkles"),
      nav("Calendar", "Calendar"),
      nav("Tasks & To-dos", "ClipboardList"),
      group("Folders", [
        group("Operations", [nav("Hiring", "Folder"), nav("Vendors", "Folder")], { icon: "Workflow", open: false }),
        group("Snippets", [nav("Replies", "Folder")], { icon: "SquareSlash", open: false }),
        group("Design", [nav("Brand", "Folder"), nav("Website", "Folder")], { icon: "Shapes", open: false }),
        group("Issues", [nav("Bugs", "Folder")], { icon: "Ghost", open: false }),
      ], { action: "Plus" }),
    ]),
    frame({ gap: 2 }, [
      el("nav-item", { label: "Go Pro", icon: "Gem", trailing: "$12/month", tone: "brand" }, pressed("pop", overlay(s.upgrade))),
      nav("Support", "Headphones"),
      nav("Setting", "Settings"),
    ]),
    frame({ fill: "muted", radius: 12, padX: 12, padY: 12, gap: 6 }, [
      words("Total storage", { weight: "semibold" }),
      note("100GB used from 512GB"),
      el("segmented-bar", { label: "Storage used", parts: "Mail: 56\nFiles: 30\nPhotos: 18\nFree: 8", legend: false }),
    ]),
  ]);
};

const mailRow = (m: Mail, selected: Mail, to?: Node) =>
  el(
    "list-item",
    {
      name: m.name,
      subtitle: m.subject,
      preview: m.preview,
      meta: m.time,
      chips: chips(m),
      pinned: !!m.pinned,
      selected: m === selected,
    },
    pressed("select", ...(to && m !== selected ? [open(to)] : [])),
  );

const listColumn = (s: Screens, folder: Folder, selected: Mail) => {
  const to = new Map([
    [BRAND, s.inbox],
    [APPROVAL, s.approval],
    [PAYMENT, s.payment],
  ]);
  const item = (m: Mail) => mailRow(m, selected, to.get(m));
  const rows =
    folder === "Inbox"
      ? [
          item(PINNED),
          group("Today", [APPROVAL, YOGA, BRAND].map(item)),
          group("Yesterday", [MEETING, PAYMENT, SUPPORT, WALTER].map(item)),
        ]
      : (folder === "Sent" ? SENT : DRAFTS).map(item);
  const tab = (label: string, active: boolean) =>
    el("button", { label, size: "sm", variant: active ? "secondary" : "ghost" }, pressed("tab"));
  return frame({ width: 360, border: "right" }, [
    row({ padX: 16, padY: 12, border: "bottom" }, [
      frame({ grow: true }, [
        words(folder === "Inbox" ? "Good Morning, Aman" : folder, { size: "lg", weight: "semibold" }),
        note(folder === "Inbox" ? "1,230 Emails" : `${rows.length} Emails`),
      ]),
      tile("ListFilter", "Filter"),
    ]),
    ...(folder === "Inbox"
      ? [row({ padX: 12, padY: 8, gap: 4, border: "bottom" }, [tab("All mail", true), tab("Unread (48)", false), tab("Others (6)", false)])]
      : []),
    frame({ grow: true, scroll: true }, rows),
  ]);
};

const reader = (s: Screens, folder: Folder, m: Mail) =>
  frame({ grow: true, hideOn: "tablet" }, [
    row({ padX: 16, padY: 12, border: "bottom" }, [
      frame({ grow: true }, [el("search-field", { placeholder: "Search Anything..." })]),
      tile("WandSparkles", "Ask AI", "violet", [], "ping"),
      tile("Calendar", "Calendar"),
    ]),
    row({ padX: 16, padY: 8, gap: 4, border: "bottom" }, [
      tile("ArrowLeft", "Back to inbox", "plain", folder === "Inbox" && m === BRAND ? [] : [open(s.inbox)], "back"),
      frame({ grow: true, height: 1 }, []),
      tile("Reply", "Reply", "plain", [overlay(s.compose)], "open"),
      tile("Forward", "Forward", "plain", [overlay(s.compose)], "open"),
      tile("Archive", "Archive", "plain", [], "swoosh"),
      tile("Trash2", "Delete", "plain", [], "trash"),
    ]),
    row({ padX: 24, padY: 12, border: "bottom" }, [
      frame({ grow: true }, [words(m.subject, { size: "md", weight: "semibold" })]),
      frame({}, [note(m.date)]),
    ]),
    frame({ padX: 12, border: "bottom" }, [
      el("list-item", {
        name: m.name,
        hint: m.address,
        subtitle: folder === "Inbox" ? "To: Aman Ansari; Cc: Lewis Heliton" : "From: Aman Ansari",
        preview: "",
        meta: "",
        verified: folder === "Inbox",
      }),
    ]),
    frame({ grow: true, scroll: true, padX: 24, padY: 16 }, [words(m.body.join("\n"))]),
    ...(folder === "Drafts"
      ? [row({ padX: 24, padY: 12, border: "top" }, [el("button", { label: "Edit draft", icon: "Pen", size: "sm" }, pressed("open", overlay(s.compose)))])]
      : []),
    ...(m.files
      ? [
          frame({ padX: 24, padY: 16, gap: 10, border: "top" }, [
            words("Attachments", { weight: "semibold" }),
            row(
              { gap: 10, scroll: true },
              m.files.map(([name, size]) => el("file-card", { name, size }, { sounds: { download: "download" } })),
            ),
          ]),
        ]
      : []),
  ]);

const app = (s: Screens, folder: Folder, m: Mail) => [
  frame({ screen: true, padX: 40, padY: 40}, [
    frame({ direction: "row", grow: true, fill: "surface", border: "all", radius: 20, shadow: true }, [
      rail(s),
      sidebar(s, folder),
      listColumn(s, folder, m),
      reader(s, folder, m),
    ]),
  ]),
];

const dialog = (items: Node[]) => [frame({ gap: 14, padX: 32, padY: 32 }, items)];

// a whole mail client: inbox, open messages, sent and drafts, with compose and upgrade as overlays
function email(): Node {
  const s: Screens = {
    inbox: page("Inbox", "/"),
    approval: page("Quality approval", "/mail/approval"),
    payment: page("Payment", "/mail/payment"),
    sent: page("Sent", "/sent"),
    drafts: page("Drafts", "/drafts"),
    compose: page("Compose", "/compose"),
    upgrade: page("Go Pro", "/upgrade"),
  };

  const screens: [Node, Folder, Mail][] = [
    [s.inbox, "Inbox", BRAND],
    [s.approval, "Inbox", APPROVAL],
    [s.payment, "Inbox", PAYMENT],
    [s.sent, "Sent", SENT[0]],
    [s.drafts, "Drafts", DRAFTS[0]],
  ];
  for (const [p, folder, m] of screens) {
    p.slots.background = [el("dawn-sky")];
    p.slots.blocks = app(s, folder, m);
  }

  s.compose.slots.blocks = dialog([
    words("New message", { size: "lg", weight: "semibold" }),
    el("input", { label: "To", block: true }),
    el("input", { label: "Subject", block: true }),
    el("textarea", { placeholder: "Write your message", maxLength: 280, block: true }),
    row({ justify: "end" }, [
      el("button", { label: "Discard", variant: "ghost" }, pressed("close", close())),
      el("button", { label: "Send", icon: "Send" }, pressed("send", close())),
    ]),
  ]);

  s.upgrade.slots.blocks = dialog([
    words("Go Pro", { size: "xl", weight: "semibold" }),
    words("More storage, AI replies and every folder rule.", { tone: "muted" }),
    el("radio-group", { options: "Monthly: $12 a month\nYearly: $115 a year" }),
    row({ justify: "end" }, [
      el("button", { label: "Not now", variant: "ghost" }, pressed("close", close())),
      el("button", { label: "Upgrade" }, pressed("success", close())),
    ]),
  ]);

  return site({ name: "Email app", scheme: "light", accent: "#1d7cf2", radius: 10 }, Object.values(s));
}

export const TEMPLATES = [
  { id: "email", name: "Email app", description: "A mail client with folders, messages, attachments, compose and sounds.", make: email },
];
