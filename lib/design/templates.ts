import { BACK, type Interaction } from "@/lib/design/interaction";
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

const act = (to: string, trigger: string, action: Interaction["action"]): Interaction => ({ ...linkTo(to, trigger, "dissolve"), action });

const at = (kind: string, x: number, y: number, props: Record<string, Value> = {}) => ({ ...build(kind, props), place: { x, y } });

const page = (name: string, path: string, slots: Partial<Record<"background" | "blocks" | "items", Node[]>> = {}) =>
  createNode("page", { props: { name, path }, slots: { background: [], blocks: [], items: [], ...slots } });

const site = (props: Record<string, Value>, pages: Node[]) => createNode("template", { props, slots: { pages, components: [] } });

const card = (x: number, y: number, title: string, body: string, action: Node) => ({
  ...createNode("card", {
    slots: {
      title: [build("text", { content: title, style: "sans", size: "md" })],
      body: [build("text", { content: body, style: "sans", size: "sm" })],
      actions: [action],
    },
  }),
  place: { x, y },
});

// a sign in placed straight on the page, wired to a welcome page and back
function signInFlow(): Node {
  const welcome = page("Welcome", "/welcome");
  const otp = at("otp-input", 0.5, 0.46);
  const passkey = at("passkey-button", 0.5, 0.58);
  otp.links = [linkTo(welcome.id, "success", "push-left", 500), act(otp.id, "error", "shake")];
  passkey.links = [linkTo(welcome.id, "verified", "zoom-in", 300)];
  const out = at("button", 0.5, 0.6, { label: "Sign out", variant: "secondary" });
  out.links = [linkTo(BACK, "press", "push-right")];
  welcome.slots.background = [build("ascii-jellyfish")];
  welcome.slots.items = [at("text", 0.5, 0.42, { content: "Welcome back", style: "display", size: "xl", effect: "glitch" }), out];
  const signIn = page("Sign in", "/", { items: [at("text", 0.5, 0.32, { content: "Sign in", style: "serif", size: "lg" }), otp, passkey] });
  return site({ name: "Sign in flow" }, [signIn, welcome]);
}

const outlined = (size: string, title: Node[], body: Node[]) => ({
  ...createNode("card", { props: { look: "outline", size, spotlight: false }, slots: { title, body, actions: [] } }),
  place: { x: 0.5, y: 0.5 },
});

const lay = (layout: string, items: Node[]) => createNode("group", { props: { layout, gap: "sm", align: "center" }, slots: { items } });

// a passwordless sign in card whose magic link pushes on to a check your inbox card and back
function magicLink(): Node {
  const inbox = page("Check your inbox", "/check-email");
  const send = build("button", { label: "Send magic link" });
  send.links = [linkTo(inbox.id, "press", "push-left")];
  const signIn = page("Sign in", "/", {
    items: [
      outlined(
        "md",
        [build("text", { content: "Sign in to Acme", style: "sans", size: "md" })],
        [
          build("caption", { content: "Welcome back. No password needed." }),
          lay("row", [build("provider-button", { provider: "google" }), build("provider-button", { provider: "github" })]),
          build("separator", { label: "or" }),
          build("input", { label: "Work email" }),
          send,
          build("separator"),
          build("caption", { content: "By continuing, you agree to the [Terms] and [Privacy Policy].", size: "xs" }),
        ],
      ),
    ],
  });
  const back = build("button", { label: "← Use a different email", variant: "ghost", size: "sm" });
  back.links = [linkTo(BACK, "press", "push-right")];
  inbox.slots.items = [
    outlined("lg", [], [
      lay("stack", [
        build("mail-sent"),
        build("text", { content: "Check your inbox", style: "sans", size: "md" }),
        build("caption", { content: "We sent a sign in link to" }),
        build("caption", { content: "**maya@gmail.com**" }),
        build("caption", { content: "From login@acme.app · expires in 15 minutes", size: "xs" }),
        lay("row", [build("provider-button", { provider: "gmail", label: "Open Gmail" }), build("provider-button", { provider: "outlook", label: "Open Outlook" })]),
        build("separator"),
        lay("row", [back, build("resend-timer", { seconds: 30 })]),
      ]),
    ]),
  ];
  return site({ name: "Magic link sign in", scheme: "light", accent: "#111111" }, [signIn, inbox]);
}

function portfolio(): Node {
  const work = page("Work", "/work", { blocks: [build("gallery-corridor")] });
  const hero = build("dimension-hero", { headline: "Studio of one", tagline: "Walk into the work." });
  hero.links = [linkTo(work.id, "exit", "fly-through")];
  return site({ name: "Portfolio", accent: "#f5a524" }, [page("Home", "/", { blocks: [hero] }), work]);
}

// a launch page whose call to action opens the waitlist as an overlay
function launch(): Node {
  const join = page("Waitlist", "/waitlist");
  const notify = at("button", 0.5, 0.64, { label: "Notify me" });
  notify.links = [act("", "press", "close")];
  join.slots.items = [
    at("text", 0.5, 0.3, { content: "Be first in line", style: "serif", size: "lg", enter: "rise" }),
    at("input", 0.5, 0.48, { label: "Email" }),
    notify,
  ];
  const cta = at("button", 0.5, 0.86, { label: "Join the waitlist", size: "lg", enter: "rise" });
  cta.links = [act(join.id, "press", "overlay")];
  const home = page("Home", "/", {
    blocks: [build("dimension-hero", { headline: "Ship the pretty version", tagline: "Interfaces that feel finished on day one." })],
    items: [at("badge", 0.5, 0.08, { label: "Launching soon", tone: "brand" }), cta],
  });
  return site({ name: "Launch page", accent: "#4785ff" }, [home, join]);
}

// pricing with a yearly switch, two plans and a checkout that shakes on a wrong code
function saas(): Node {
  const done = page("Welcome", "/welcome", {
    items: [at("text", 0.5, 0.4, { content: "You are in", style: "display", size: "xl", enter: "blur" })],
  });
  const otp = at("otp-input", 0.5, 0.5);
  otp.links = [linkTo(done.id, "success", "push-left", 400), act(otp.id, "error", "shake")];
  const checkout = page("Checkout", "/checkout", {
    items: [at("text", 0.5, 0.34, { content: "Confirm with the code we sent", style: "sans", size: "md" }), otp],
  });
  const save = at("badge", 0.62, 0.3, { label: "Save 20%", tone: "success", hidden: true });
  const yearly = at("switch", 0.46, 0.3, { label: "Yearly billing", checked: false });
  yearly.links = [act(save.id, "toggle", "toggle")];
  const pick = (label: string, kind = "button") => {
    const b = build(kind, { label });
    b.links = [linkTo(checkout.id, "press", "slide-left")];
    return b;
  };
  const pricing = page("Pricing", "/", {
    items: [
      at("text", 0.5, 0.16, { content: "Simple pricing", style: "display", size: "xl", enter: "rise" }),
      yearly,
      save,
      { ...card(0.36, 0.62, "Starter", "For side projects. Every primitive, forever.", pick("Choose Starter")), props: { enter: "rise" } },
      { ...card(0.64, 0.62, "Pro", "For teams. Sounds, blocks and the studio.", pick("Upgrade to Pro", "metal-button")), props: { enter: "rise" } },
    ],
  });
  return site({ name: "SaaS pricing", accent: "#7c5cff", scheme: "dark" }, [pricing, checkout, done]);
}

export const TEMPLATES = [
  {
    id: "magic-link",
    name: "Magic link sign in",
    description: "Google, GitHub or an email link, then a check your inbox screen.",
    make: magicLink,
  },
  { id: "launch", name: "Launch page", description: "A hero, a badge and a waitlist that opens as an overlay.", make: launch },
  { id: "saas", name: "SaaS pricing", description: "Plans, a yearly switch and a checkout with a code.", make: saas },
  { id: "portfolio", name: "Portfolio", description: "A hero that flies straight into a gallery corridor.", make: portfolio },
  { id: "sign-in", name: "Sign in flow", description: "A code or a passkey, then a welcome page and back.", make: signInFlow },
];
