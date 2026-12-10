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
type Extra = Partial<Pick<Node, "sounds" | "links">>;

const page = (name: string, path: string) =>
  createNode("page", { props: { name, path }, slots: { background: [], blocks: [], items: [] } });

const site = (props: Props, pages: Node[]) => createNode("template", { props, slots: { pages, components: [] } });

// a node with its sounds and interactions
const el = (kind: string, props: Props = {}, extra: Extra = {}): Node => ({ ...build(kind, props), ...extra });

const frame = (props: Props, items: Node[]) =>
  createNode("frame", { props: { gap: 0, padX: 0, padY: 0, ...props }, slots: { background: [], items } });
const row = (props: Props, items: Node[]) => frame({ direction: "row", align: "center", gap: 8, ...props }, items);

const words = (content: string, props: Props = {}) => el("paragraph", { content, ...props });
const note = (content: string) => words(content, { size: "xs", tone: "muted" });

// app screens swap in place, and scrolling a list must never lead back
const open = (to: Node, trigger = "press", delay = 0): Interaction => ({ ...linkTo(to.id, trigger, "instant", delay), oneWay: true });
const overlay = (to: Node): Interaction => ({ ...linkTo(to.id, "press", "dissolve"), action: "overlay" });
const close = (): Interaction => ({ ...linkTo("", "press", "dissolve"), action: "close" });

const pressed = (sound: string, ...links: Interaction[]): Extra => ({ sounds: { press: sound }, links });

const tile = (icon: string, label: string, tone = "plain", links: Interaction[] = [], sound = "tap") =>
  el("icon-tile", { icon, label, tone }, pressed(sound, ...links));
const button = (label: string, props: Props, sound: string, ...links: Interaction[]) => el("button", { label, ...props }, pressed(sound, ...links));
const toggle = (checked: boolean) => el("switch", { label: "On", checked }, { sounds: { toggle: "tap" } });
const check = (label: string, checked = false) => el("checkbox", { label, checked }, { sounds: { toggle: checked ? "tap" : "success" } });
const choices = (options: string) => el("radio-group", { options }, { sounds: { select: "select" } });
const file = (name: string, size: string) => el("file-card", { name, size }, { sounds: { download: "download" } });
const person = (name: string, subtitle: string, meta = "", extra: Extra = {}) =>
  el("list-item", { name, subtitle, preview: "", meta }, extra);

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
  body: ["Hi Kislay,", ...body, "Best regards,", name.split(" ")[0]],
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
const YOGA = mail("Daisy Philips", "Yoga Workshop", "Hey Kislay, are you ready for the todays yoga...", "1 hour ago", [
  "Are you ready for today's yoga workshop? We start at six on the roof.",
]);
const BRAND = mail("Joseph Brown", "Client's Branding Summary", "Hi Kislay! Please take a look at this client's bra...", "2 hours ago", [
  "I hope you're doing well.",
  "I'm sharing a brief summary of the new client's branding guidelines for your review. The objective is to ensure clarity and alignment before we move forward with the project.",
  "Please find three documents attached to this email:",
  "1. Brand Overview & Vision",
  "2. Visual Identity Guidelines",
  "3. Tone of Voice & Usage Rules",
  "Let me know if you have any questions. Looking forward to your feedback.",
], { files: [["Documents.pdf", "2.8 MB"], ["Reference.jpg", "156 KB"], ["Guide.png", "12.6 MB"]] });
const MEETING = mail("Amanda Brady", "Meeting Reminder: 3 PM Today", "Hey Kislay! today we have a meeting with clien...", "12, Dec", [
  "A quick reminder that we meet the client at 3 PM.",
]);
const PAYMENT = mail("Mark Holland", "Payment Done!", "Hello Kislay! the 50% upfront payment is done...", "12, Dec", [
  "The 50% upfront payment is done. The invoice and a screenshot are attached.",
], { files: [["Invoice.pdf", "220 KB"], ["Screenshot.jpg", "310 KB"]] });
const SUPPORT = mail("Uber Support", "Your Query is resolved", "Thank you for contacting Uber Priority Suppor...", "12, Dec", [
  "Thank you for contacting priority support. Your query is now resolved.",
]);
const WALTER = mail("Walter White", "Say My Name!", "I'm the one who made that product so you ha...", "12, Dec", [
  "I made that product, so you have to run the changes past me first.",
]);

const ARCHIVED = [
  mail("Lewis Heliton", "Offsite venue shortlist", "Three places that can take all of us...", "9, Dec", [
    "Three places can take all of us in January. My vote is the farmhouse.",
  ], { files: [["Venues.pdf", "1.4 MB"]] }),
  mail("Design Weekly", "Five layouts worth stealing", "This week: dashboards that breathe...", "5, Dec", [
    "This week: dashboards that breathe, calmer settings pages and better empty states.",
  ]),
];
const SPAM = mail("Lucky Draw", "You have won a prize!!!", "Click now to claim your reward before...", "8, Dec", [
  "Click now to claim your reward before midnight.",
]);
const TRASHED = mail("Cloud Backup", "Your backup finished", "All files are safe. Nothing to do...", "2, Dec", [
  "All files are safe. There is nothing for you to do.",
]);
const FOLDERS: Record<string, Mail> = {
  Hiring: mail("Priya Shah", "Two candidates to meet", "Both did well on the exercise...", "11, Dec", [
    "Both candidates did well on the exercise. Can you meet them on Monday?",
  ], { files: [["Resumes.pdf", "980 KB"]] }),
  Vendors: mail("Northwind Print", "Quote for the event banners", "Here is the quote you asked for...", "10, Dec", [
    "Here is the quote you asked for. It holds for two weeks.",
  ], { files: [["Quote.pdf", "180 KB"]] }),
  Replies: mail("Nina Cole", "Saved reply that worked well", "Your thank you note got a lovely answer...", "4, Dec", [
    "Your thank you note got a lovely answer. Keep that one handy.",
  ]),
  Brand: mail("Joseph Brown", "Logo files, final round", "The final logo set is ready...", "3, Dec", [
    "The final logo set is ready in every size.",
  ], { files: [["Logos.png", "4.2 MB"]] }),
  Website: mail("Elvia Atkins", "New pricing page is live", "Take a look when you get a minute...", "2, Dec", [
    "The new pricing page is live. Take a look when you get a minute.",
  ]),
  Bugs: mail("Walter White", "Export button does nothing", "On the billing screen, pressing export...", "1, Dec", [
    "On the billing screen, pressing export does nothing. Can someone check?",
  ], { files: [["Recording.png", "820 KB"]] }),
};

const ME = "kislay@acme.co";
const sent = (to: string, subject: string, preview: string, time: string, body: string): Mail => ({
  name: to,
  address: `${to.split(" ")[0].toLowerCase()}@acme.co`,
  subject,
  preview,
  time,
  date: time,
  body: [`Hi ${to.split(" ")[0]},`, body, "Thanks,", "Kislay"],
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

type Box = { name: string; path: string; mails: Mail[]; note?: string };

const BOXES: Box[] = [
  // the inbox opens on its first mail here, but lists them by day
  { name: "Inbox", path: "/mail", mails: [BRAND, PINNED, APPROVAL, YOGA, MEETING, PAYMENT, SUPPORT, WALTER], note: "1,230 Emails" },
  { name: "Sent", path: "/sent", mails: SENT },
  { name: "Drafts", path: "/drafts", mails: DRAFTS },
  { name: "Archive", path: "/archive", mails: ARCHIVED },
  { name: "Spam", path: "/spam", mails: [SPAM] },
  { name: "Trash", path: "/trash", mails: [TRASHED] },
  ...Object.entries(FOLDERS).map(([name, m]) => ({ name, path: `/folders/${name.toLowerCase()}`, mails: [m] })),
];
// views of the inbox: their rows open the same pages the inbox does
const VIEWS: Box[] = [
  { name: "Unread", path: "/mail/unread", mails: [APPROVAL, YOGA, BRAND], note: "48 unread" },
  { name: "Others", path: "/mail/others", mails: [SUPPORT, WALTER], note: "6 Emails" },
  { name: "Search results", path: "/search", mails: [BRAND, PAYMENT, APPROVAL], note: "3 matches" },
];

const SECTIONS = {
  ai: ["AI features", "/ai"],
  answer: ["AI draft", "/ai/draft"],
  calendar: ["Calendar", "/calendar"],
  tasks: ["Tasks & To-dos", "/tasks"],
  contacts: ["Contacts", "/contacts"],
  automations: ["Automations", "/automations"],
  snippets: ["Snippets", "/snippets"],
  support: ["Support", "/support"],
  profile: ["Profile", "/settings"],
  notifications: ["Notifications", "/settings/notifications"],
  appearance: ["Appearance", "/settings/appearance"],
  billing: ["Billing", "/settings/billing"],
  security: ["Security", "/settings/security"],
  signin: ["Sign in", "/sign-in"],
  verify: ["Check your email", "/sign-in/verify"],
  welcome: ["Welcome", "/welcome"],
} satisfies Record<string, [string, string]>;

const DIALOGS = {
  compose: ["Compose", "/compose"],
  reply: ["Reply", "/reply"],
  delivered: ["Message sent", "/compose/sent"],
  upgrade: ["Go Pro", "/upgrade"],
  upgraded: ["You are on Pro", "/upgrade/done"],
  account: ["Accounts", "/accounts"],
  filter: ["Filter", "/filter"],
  remove: ["Move to Trash", "/delete"],
  event: ["New event", "/calendar/new"],
  task: ["New task", "/tasks/new"],
  folder: ["New folder", "/folders/new"],
  addons: ["Add an app", "/apps"],
  saved: ["Saved", "/saved"],
} satisfies Record<string, [string, string]>;

type Screens = Record<keyof typeof SECTIONS | keyof typeof DIALOGS, Node> & {
  // the first page of each box or view, and the page where each message reads
  box: Record<string, Node>;
  home: Map<Mail, Node>;
};

const rail = (s: Screens) =>
  frame({ width: 64, align: "center", gap: 12, padY: 16, border: "right", hideOn: "phone" }, [
    tile("LayoutGrid", "Home", "dark", [open(s.box.Inbox)]),
    tile("Mail", "Mail", "violet", [open(s.box.Inbox)]),
    tile("Workflow", "Automations", "sky", [open(s.automations)]),
    tile("SquareSlash", "Snippets", "amber", [open(s.snippets)]),
    tile("Users", "Contacts", "emerald", [open(s.contacts)]),
    tile("Plus", "Add an app", "neutral", [overlay(s.addons)], "open"),
  ]);

const searchBox = (s: Screens, placeholder: string, shortcut = "") =>
  el("search-field", { placeholder, shortcut }, { sounds: { submit: "swoosh" }, links: [open(s.box["Search results"], "submit")] });

const sidebar = (s: Screens, active: string) => {
  const nav = (label: string, icon: string, to: Node) =>
    el("nav-item", { label, icon, active: label === active }, pressed("tab", ...(label === active ? [] : [open(to)])));
  const folders = (title: string, icon: string, names: string[]) =>
    group(title, names.map((n) => nav(n, "Folder", s.box[n])), { icon, open: names.includes(active) });
  return frame({ width: 232, gap: 10, padX: 12, padY: 12, border: "right", hideOn: "phone" }, [
    el("list-item", { name: "Kislay", subtitle: ME, preview: "", meta: "", trailing: "EllipsisVertical" }, pressed("menu", overlay(s.account))),
    searchBox(s, "Search", "⌘K"),
    button("Compose email", { icon: "Pen", block: true }, "open", overlay(s.compose)),
    frame({ grow: true, scroll: true, gap: 2 }, [
      note("General"),
      nav("Inbox", "Inbox", s.box.Inbox),
      nav("Sent", "Send", s.box.Sent),
      nav("Drafts", "FilePen", s.box.Drafts),
      nav("AI features", "Sparkles", s.ai),
      nav("Calendar", "Calendar", s.calendar),
      nav("Tasks & To-dos", "ClipboardList", s.tasks),
      nav("Archive", "Archive", s.box.Archive),
      nav("Spam", "OctagonAlert", s.box.Spam),
      nav("Trash", "Trash2", s.box.Trash),
      group("Folders", [
        folders("Operations", "Workflow", ["Hiring", "Vendors"]),
        folders("Snippets", "SquareSlash", ["Replies"]),
        folders("Design", "Shapes", ["Brand", "Website"]),
        folders("Issues", "Ghost", ["Bugs"]),
        el("nav-item", { label: "New folder", icon: "Plus" }, pressed("open", overlay(s.folder))),
      ]),
    ]),
    frame({ gap: 2 }, [
      el("nav-item", { label: "Go Pro", icon: "Gem", trailing: "$12/month", tone: "brand" }, pressed("pop", overlay(s.upgrade))),
      nav("Support", "Headphones", s.support),
      nav("Setting", "Settings", s.profile),
    ]),
    frame({ fill: "muted", radius: 12, padX: 12, padY: 12, gap: 6 }, [
      words("Total storage", { weight: "semibold" }),
      note("100GB used from 512GB"),
      el("segmented-bar", { label: "Storage used", parts: "Mail: 56\nFiles: 30\nPhotos: 18\nFree: 8", legend: false }),
    ]),
  ]);
};

// the app window on the sky: rail and sidebar, then whatever the screen is for
const app = (s: Screens, active: string, panes: Node[]) => [
  frame({ screen: true, padX: 40, padY: 40 }, [
    frame({ direction: "row", grow: true, fill: "surface", border: "all", radius: 20, shadow: true }, [rail(s), sidebar(s, active), ...panes]),
  ]),
];

const TABS = [
  ["Inbox", "All mail"],
  ["Unread", "Unread (48)"],
  ["Others", "Others (6)"],
];

const listColumn = (s: Screens, box: Box, selected: Mail) => {
  const item = (m: Mail) =>
    el(
      "list-item",
      { name: m.name, subtitle: m.subject, preview: m.preview, meta: m.time, chips: chips(m), pinned: !!m.pinned, selected: m === selected },
      pressed("select", ...(m === selected ? [] : [open(s.home.get(m)!)])),
    );
  return frame({ width: 360, border: "right" }, [
    row({ padX: 16, padY: 12, border: "bottom" }, [
      frame({ grow: true }, [
        words(box.name === "Inbox" ? "Good Morning, Kislay" : box.name, { size: "lg", weight: "semibold" }),
        note(box.note ?? `${box.mails.length} Emails`),
      ]),
      tile("ListFilter", "Filter", "plain", [overlay(s.filter)], "open"),
    ]),
    ...(TABS.some(([view]) => view === box.name)
      ? [
          row(
            { padX: 12, padY: 8, gap: 4, border: "bottom" },
            TABS.map(([view, label]) =>
              button(label, { size: "sm", variant: view === box.name ? "secondary" : "ghost" }, "tab", ...(view === box.name ? [] : [open(s.box[view])])),
            ),
          ),
        ]
      : []),
    frame(
      { grow: true, scroll: true },
      box.name === "Inbox"
        ? [item(PINNED), group("Today", [APPROVAL, YOGA, BRAND].map(item)), group("Yesterday", [MEETING, PAYMENT, SUPPORT, WALTER].map(item))]
        : box.mails.map(item),
    ),
  ]);
};

const reader = (s: Screens, box: Box, m: Mail) => {
  const outgoing = box.name === "Sent" || box.name === "Drafts";
  return frame({ grow: true, hideOn: "tablet" }, [
    row({ padX: 16, padY: 12, border: "bottom" }, [
      frame({ grow: true }, [searchBox(s, "Search Anything...")]),
      tile("WandSparkles", "Ask AI", "violet", [open(s.ai)], "ping"),
      tile("Calendar", "Calendar", "plain", [open(s.calendar)]),
    ]),
    row({ padX: 16, padY: 8, gap: 4, border: "bottom" }, [
      tile("ArrowLeft", "Back to inbox", "plain", box.name === "Inbox" && m === BRAND ? [] : [open(s.box.Inbox)], "back"),
      frame({ grow: true, height: 1 }, []),
      tile("Reply", "Reply", "plain", [overlay(s.reply)], "open"),
      tile("Forward", "Forward", "plain", [overlay(s.compose)], "open"),
      tile("Archive", "Archive", "plain", box.name === "Archive" ? [] : [open(s.box.Archive)], "swoosh"),
      tile("Trash2", "Delete", "plain", [overlay(s.remove)], "trash"),
    ]),
    row({ padX: 24, padY: 12, border: "bottom" }, [
      frame({ grow: true }, [words(m.subject, { size: "md", weight: "semibold" })]),
      frame({}, [note(m.date)]),
    ]),
    frame({ padX: 12, border: "bottom" }, [
      el("list-item", {
        name: m.name,
        hint: m.address,
        subtitle: outgoing ? "From: Kislay" : "To: Kislay; Cc: Lewis Heliton",
        preview: "",
        meta: "",
        verified: !outgoing && box.name !== "Spam",
      }),
    ]),
    frame({ grow: true, scroll: true, padX: 24, padY: 16 }, [words(m.body.join("\n"))]),
    ...(box.name === "Drafts"
      ? [row({ padX: 24, padY: 12, border: "top" }, [button("Edit draft", { icon: "Pen", size: "sm" }, "open", overlay(s.compose))])]
      : []),
    ...(m.files
      ? [
          frame({ padX: 24, padY: 16, gap: 10, border: "top" }, [
            words("Attachments", { weight: "semibold" }),
            row({ gap: 10, scroll: true }, m.files.map(([name, size]) => file(name, size))),
          ]),
        ]
      : []),
  ]);
};

// a screen that is not a mailbox: a heading, its action and a scrolling body
const pane = (title: string, sub: string, actions: Node[], body: Node[]) =>
  frame({ grow: true }, [
    row({ padX: 24, padY: 12, border: "bottom" }, [
      frame({ grow: true }, [words(title, { size: "lg", weight: "semibold" }), note(sub)]),
      ...actions,
    ]),
    frame({ grow: true, scroll: true, padX: 24, padY: 20, gap: 14 }, body),
  ]);

const card = (items: Node[], props: Props = {}) => frame({ border: "all", radius: 14, padX: 16, padY: 14, gap: 8, ...props }, items);
const setting = (title: string, sub: string, control: Node) =>
  card([frame({ grow: true }, [words(title, { weight: "semibold" }), note(sub)]), control], { direction: "row", align: "center" });
const heading = (title: string) => words(title, { weight: "semibold" });

const settings = (s: Screens, current: Node, body: Node[]) =>
  app(s, "Setting", [
    pane("Settings", String(current.props.name), [], [
      row(
        { gap: 4 },
        [s.profile, s.notifications, s.appearance, s.billing, s.security].map((p) =>
          button(String(p.props.name), { size: "sm", variant: p === current ? "secondary" : "ghost" }, "tab", ...(p === current ? [] : [open(p)])),
        ),
      ),
      ...body,
    ]),
  ]);

function tools(s: Screens) {
  const draft = (label: string) => button(label, { size: "sm", variant: "secondary", icon: "Sparkles" }, "ping", open(s.answer));
  const insert = () => button("Use", { size: "sm", variant: "secondary" }, "open", overlay(s.compose));
  const add = (label: string, to: Node) => button(label, { size: "sm", icon: "Plus" }, "open", overlay(to));

  s.ai.slots.blocks = app(s, "AI features", [
    pane("AI features", "Summaries and drafts from your mail", [], [
      words("What do you need?", { size: "md", weight: "semibold" }),
      row({ gap: 8 }, [draft("Summarise today"), draft("Draft a reply"), draft("Find action items")]),
      card([
        heading("Today in your inbox"),
        words("Julley needs your sign off on the quality check.\nJoseph sent the branding summary with three files.\nYou meet the client at 3 PM.", { tone: "muted" }),
      ]),
      el("voice-bar", { placeholder: "Ask about your mail" }, { sounds: { voice: "ping", submit: "send" }, links: [open(s.answer, "submit")] }),
    ]),
  ]);
  s.answer.slots.blocks = app(s, "AI features", [
    pane("AI draft", "A reply to Joseph Brown", [button("Back", { size: "sm", variant: "ghost" }, "back", open(s.ai))], [
      card([words("Hi Joseph,\nThanks for the summary. The direction looks right to me.\nCan we walk through the tone of voice page tomorrow morning?\nBest,\nKislay")]),
      row({ gap: 8 }, [button("Use this draft", { icon: "Check" }, "success", overlay(s.compose)), draft("Try again")]),
    ]),
  ]);

  s.calendar.slots.blocks = app(s, "Calendar", [
    pane("Calendar", "Your month at a glance", [add("New event", s.event)], [
      el(
        "month-calendar",
        { year: 2026, month: 12, today: 13, events: "13: Client at 3 PM\n13: Yoga at 6\n16: Design review\n18: Offsite\n22: Release" },
        { sounds: { select: "select" } },
      ),
    ]),
  ]);

  s.tasks.slots.blocks = app(s, "Tasks & To-dos", [
    pane("Tasks & To-dos", "3 left for today", [add("New task", s.task)], [
      card([heading("This week"), el("progress", { value: 40 })]),
      card([heading("Today"), check("Sign off the quality check"), check("Reply to Joseph"), check("Bring candles for Lewis")]),
      card([heading("Later"), check("Book the offsite venue"), check("Review the print quote")]),
      card([heading("Done"), check("Send the release plan", true), check("Pay the hosting invoice", true)]),
    ]),
  ]);

  s.contacts.slots.blocks = app(s, "", [
    pane("Contacts", "Press a person to write to them", [], [
      card(
        BOXES[0].mails.map((m) => person(m.name, m.address, "", pressed("open", overlay(s.compose)))),
        { gap: 0, padX: 4, padY: 4 },
      ),
    ]),
  ]);

  s.automations.slots.blocks = app(s, "", [
    pane("Automations", "Rules that run on new mail", [], [
      setting("File invoices", "Anything with an invoice goes to Vendors", toggle(true)),
      setting("Quiet newsletters", "Skip the inbox, keep them in Archive", toggle(true)),
      setting("Flag the boss", "Pin anything from your manager", toggle(false)),
      setting("Out of office", "Reply once to each sender", toggle(false)),
    ]),
  ]);

  s.snippets.slots.blocks = app(s, "", [
    pane("Snippets", "Replies you send often", [], [
      setting("Thanks for reaching out", "I will get back to you within two working days.", insert()),
      setting("Meeting link", "Here is the link for our call.", insert()),
      setting("Payment received", "Thanks, the payment arrived today.", insert()),
    ]),
  ]);

  const faq = (title: string, answer: string) => group(title, [words(answer, { tone: "muted" })], { open: false });
  s.support.slots.blocks = app(s, "Support", [
    pane("Support", "We usually answer within a day", [], [
      card([
        faq("How do I add another account?", "Open Settings, then Profile, and add the other account."),
        faq("Can I get a deleted message back?", "Yes. It stays in Trash for 30 days."),
        faq("What does Pro add?", "More storage, AI replies and folder rules."),
      ]),
      card([
        heading("Contact us"),
        el("input", { label: "Subject", block: true }),
        el("textarea", { placeholder: "Tell us what happened", maxLength: 280, block: true }),
        row({ justify: "end" }, [button("Send", { icon: "Send" }, "send", overlay(s.delivered))]),
      ]),
    ]),
  ]);

  const save = () => row({}, [button("Save changes", {}, "success", overlay(s.saved))]);
  s.profile.slots.blocks = settings(s, s.profile, [
    card([person("Kislay", ME)]),
    card([
      el("input", { label: "Full name", block: true }),
      el("input", { label: "Job title", block: true }),
      el("textarea", { placeholder: "Email signature", maxLength: 200, block: true }),
    ]),
    save(),
  ]);
  s.notifications.slots.blocks = settings(s, s.notifications, [
    setting("Desktop alerts", "Show a note when mail arrives", toggle(true)),
    setting("Sounds", "Play a sound for new mail", toggle(true)),
    setting("Daily summary", "One email each morning", toggle(false)),
    save(),
  ]);
  s.appearance.slots.blocks = settings(s, s.appearance, [
    card([heading("Density"), choices("Comfortable: Room to breathe\nCompact: More rows on screen")]),
    card([heading("Language"), el("select", { placeholder: "English", options: "English\nHindi\nSpanish\nFrench" }, { sounds: { select: "select" } })]),
    save(),
  ]);
  s.billing.slots.blocks = settings(s, s.billing, [
    setting("Free plan", "512GB of storage", button("Upgrade", { size: "sm" }, "pop", overlay(s.upgrade))),
    card([heading("Storage"), el("segmented-bar", { label: "Storage used", parts: "Mail: 56\nFiles: 30\nPhotos: 18\nFree: 8" })]),
    card([heading("Invoices"), row({ gap: 10 }, [file("November.pdf", "96 KB"), file("October.pdf", "96 KB")])]),
  ]);
  s.security.slots.blocks = settings(s, s.security, [
    setting("Passkey", "Sign in with your face or fingerprint", el("passkey-button", { label: "Add passkey" }, { sounds: { verified: "success" } })),
    setting("Two step sign in", "Ask for a code on new devices", toggle(true)),
    card([heading("Where you are signed in"), person("Windows laptop", "Chrome, this device", "Now"), person("Phone", "Mail app", "2 days ago")]),
    row({}, [button("Sign out", { variant: "destructive", icon: "LogOut" }, "close", open(s.signin))]),
  ]);
}

// signing in happens on the sky, in one card
const gate = (title: string, sub: string, items: Node[]) => [
  frame({ screen: true, align: "center", justify: "center", padX: 24, padY: 24 }, [
    frame({ width: 380, align: "center", gap: 14, padX: 32, padY: 32, fill: "surface", border: "all", radius: 20, shadow: true }, [
      frame({ align: "center", gap: 4 }, [words(title, { size: "xl", weight: "semibold" }), words(sub, { tone: "muted" })]),
      ...items,
    ]),
  ]),
];

function doors(s: Screens) {
  const enter = (trigger: string): Extra => ({ sounds: { [trigger]: "success" }, links: [open(s.box.Inbox, trigger)] });
  s.signin.slots.blocks = gate("Welcome back", "Sign in to your mail", [
    el("provider-button", { provider: "google" }, enter("press")),
    el("passkey-button", { label: "Sign in with passkey" }, enter("verified")),
    el("separator", { label: "or" }),
    el("input", { label: "Work email", block: true }),
    button("Email me a code", { block: true }, "send", open(s.verify)),
  ]);
  s.verify.slots.blocks = gate("Check your email", "Type 123456 to continue", [
    el("otp-input", { label: "Code", length: 6, code: "123456" }, { sounds: { success: "success", error: "ping" }, links: [open(s.welcome, "success", 600)] }),
    el("resend-timer", { seconds: 30, label: "Resend code" }),
    button("Use another email", { variant: "ghost", size: "sm" }, "back", open(s.signin)),
  ]);
  s.welcome.slots.blocks = gate("You are in", "How should your inbox look?", [
    choices("Focused: Important mail first\nEverything: Newest mail first"),
    button("Open my inbox", { block: true }, "success", open(s.box.Inbox)),
  ]);
}

const dialog = (title: string, sub: string, items: Node[], ...actions: Node[]) => [
  frame({ gap: 14, padX: 32, padY: 32 }, [
    frame({ gap: 4 }, [words(title, { size: "lg", weight: "semibold" }), ...(sub ? [words(sub, { tone: "muted" })] : [])]),
    ...items,
    row({ justify: "end" }, actions),
  ]),
];

function dialogs(s: Screens) {
  const cancel = (label = "Cancel") => button(label, { variant: "ghost" }, "close", close());
  const done = () => button("Done", {}, "close", close());
  const confirm = (label: string) => button(label, {}, "success", close());
  const field = (label: string) => el("input", { label, block: true });
  const message = (placeholder: string) => el("textarea", { placeholder, maxLength: 280, block: true });
  const send = () => button("Send", { icon: "Send" }, "send", overlay(s.delivered));
  const fill = (to: Node, title: string, sub: string, items: Node[], ...actions: Node[]) => {
    to.slots.blocks = dialog(title, sub, items, ...actions);
  };

  fill(s.compose, "New message", "", [field("To"), field("Subject"), message("Write your message")], cancel("Discard"), send());
  fill(s.reply, "Reply", "Your reply goes to the sender", [message("Write your reply")], cancel("Discard"), send());
  fill(s.delivered, "Message sent", "It is on its way.", [], done());
  fill(s.saved, "Saved", "Your changes are in place.", [], done());
  fill(
    s.upgrade,
    "Go Pro",
    "More storage, AI replies and every folder rule.",
    [choices("Monthly: $12 a month\nYearly: $115 a year")],
    cancel("Not now"),
    button("Upgrade", {}, "success", overlay(s.upgraded)),
  );
  fill(s.upgraded, "You are on Pro", "Everything is unlocked.", [], done());
  fill(s.account, "Accounts", "", [
    frame({ gap: 2 }, [person("Kislay", ME, "Active", pressed("select", close())), person("Kislay Personal", "kislay@home.me", "", pressed("select", close()))]),
    el("separator"),
    frame({ gap: 2 }, [
      el("nav-item", { label: "Profile", icon: "User" }, pressed("tab", open(s.profile))),
      el("nav-item", { label: "Billing", icon: "CreditCard" }, pressed("tab", open(s.billing))),
      el("nav-item", { label: "Sign out", icon: "LogOut" }, pressed("close", open(s.signin))),
    ]),
  ], cancel("Close"));
  fill(
    s.filter,
    "Filter mail",
    "",
    [check("Has attachments"), check("From people I know"), check("Pinned only")],
    cancel(),
    button("Show unread", {}, "success", open(s.box.Unread)),
  );
  fill(s.remove, "Move to Trash?", "You can get it back for 30 days.", [], cancel(), button("Move to Trash", { variant: "destructive" }, "trash", open(s.box.Trash)));
  fill(s.event, "New event", "", [field("Title"), field("When"), field("Guests")], cancel(), confirm("Add event"));
  fill(s.task, "New task", "", [field("Task"), field("Due")], cancel(), confirm("Add task"));
  fill(s.folder, "New folder", "", [field("Folder name")], cancel(), confirm("Create"));
  fill(
    s.addons,
    "Add an app",
    "",
    [setting("Meetings", "Video calls from any thread", toggle(false)), setting("Drive", "Attach files without uploading", toggle(false))],
    done(),
  );
}

// a whole mail client: every mailbox and message, the tools around them, settings, sign in and dialogs
function email(): Node {
  const s = { box: {}, home: new Map() } as Screens;
  const reading: [Node, Box, Mail][] = [];
  for (const b of BOXES) {
    b.mails.forEach((m, i) => {
      const p = i ? page(m.subject, `${b.path}/${i}`) : page(b.name, b.name === "Inbox" ? "/" : b.path);
      if (!i) s.box[b.name] = p;
      s.home.set(m, p);
      reading.push([p, b, m]);
    });
  }
  for (const b of VIEWS) {
    s.box[b.name] = page(b.name, b.path);
    reading.push([s.box[b.name], b, b.mails[0]]);
  }
  const make = (list: Record<string, [string, string]>) =>
    Object.entries(list).map(([key, [name, path]]) => {
      const p = page(name, path);
      Object.assign(s, { [key]: p });
      return p;
    });
  const full = [...reading.map(([p]) => p), ...make(SECTIONS)];
  const over = make(DIALOGS);

  for (const [p, b, m] of reading) {
    const active = TABS.some(([view]) => view === b.name) ? "Inbox" : b.name;
    p.slots.blocks = app(s, active, [listColumn(s, b, m), reader(s, b, m)]);
  }
  tools(s);
  doors(s);
  dialogs(s);
  for (const p of full) p.slots.background = [el("rising-glow", { lines: "", emphasis: "" })];

  return site({ name: "Email app", scheme: "light", accent: "#1d7cf2", radius: 10 }, [...full, ...over]);
}

export const TEMPLATES = [
  {
    id: "email",
    name: "Email app",
    description: "A mail app with every mailbox, calendar, tasks, AI drafts, settings, sign in and sounds.",
    make: email,
  },
];
