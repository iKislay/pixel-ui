import type { Node } from "@/lib/design/node";

// what someone pastes into their coding agent to fold the exported site into a project they already have
export function aiPrompt(root: Node, code: string): string {
  const pages = (root.slots.pages ?? []).map((p) => `- ${String(p.props.name ?? "Page")} at ${String(p.props.path ?? "/")}`);
  return [
    "I designed a multi-page site in Pixel UI Studio and want it added to my existing project.",
    "The code below is one React file that holds every page and the navigation between them. Do not paste it in as one page.",
    "",
    "Pages in the design:",
    ...pages,
    "",
    "Steps:",
    "1. Look at my project first: framework, router, styling setup, and where components live. Follow its conventions.",
    "2. Install the parts with the shadcn command in the comment at the top of the file. Skip any my project already has.",
    "3. Make one route per page at the paths above with my router. If a path clashes with a route I already have, ask me before replacing it.",
    "4. Turn the in-file navigation (go, back, the page stack) into my router's links and navigation. Pages opened as overlays stay dialogs.",
    "5. Put what pages share, like the theme style on the outer div and any helpers, in one shared layout or module instead of copying it into every page.",
    "6. Keep the copy, classes and layout as they are unless they clash with my styles. Do not add features.",
    "7. If my project is not React with Tailwind, tell me what would change before converting anything.",
    "",
    "```tsx",
    code.trimEnd(),
    "```",
    "",
  ].join("\n");
}
