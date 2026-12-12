import path from "node:path";
import { ESLint } from "eslint";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { parseDoc } from "@/lib/design/doc";
import { exportCode, proParts } from "@/lib/design/export";
import { ACTIONS, BACK, type Interaction } from "@/lib/design/interaction";
import { build, createNode, type Node } from "@/lib/design/node";
import { DEFINITIONS, isPart, triggers } from "@/lib/design/registry";
import { linkTo, TEMPLATES } from "@/lib/design/templates";

const ROOT = path.resolve(__dirname, "../..");
const FILE = path.join(ROOT, "app", "__export_check__.tsx");

// type-checks the code as if it sat in the project, against the real components, without writing it to disk
function typeErrors(code: string) {
  const config = ts.readConfigFile(path.join(ROOT, "tsconfig.json"), ts.sys.readFile).config;
  const { options } = ts.parseJsonConfigFileContent(config, ts.sys, ROOT);
  // the pro sound lib installs to lib/sound in a buyer's project
  const sound = [path.join(ROOT, "pro/lib/sound.ts"), path.join(ROOT, "lib/pro-fallback/sound.ts")];
  const opts = { ...options, noEmit: true, incremental: false, paths: { "@/lib/pixel/sound": sound, ...options.paths } };
  const host = ts.createCompilerHost(opts);
  const read = host.getSourceFile;
  host.getSourceFile = (name, lang, ...rest) =>
    path.resolve(name) === FILE ? ts.createSourceFile(name, code, lang, true, ts.ScriptKind.TSX) : read(name, lang, ...rest);
  const exists = host.fileExists;
  host.fileExists = (name) => path.resolve(name) === FILE || exists(name);
  const program = ts.createProgram([FILE], opts, host);
  return ts.getPreEmitDiagnostics(program, program.getSourceFile(FILE)).map((d) => ts.flattenDiagnosticMessageText(d.messageText, "\n"));
}

async function lintErrors(code: string) {
  const [result] = await new ESLint({ cwd: ROOT }).lintText(code, { filePath: FILE });
  return result.messages.map((m) => `${m.line}:${m.column} ${m.message}`);
}

// every name the code calls or reads, so text that escaped a string would show up here
function identifiers(code: string) {
  const out = new Set<string>();
  const visit = (n: ts.Node) => {
    if (ts.isIdentifier(n)) out.add(n.text);
    n.forEachChild(visit);
  };
  visit(ts.createSourceFile("x.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  return out;
}

const action = (to: string, trigger: string, act: Interaction["action"]): Interaction => ({ ...linkTo(to, trigger, "instant", 120), action: act });

// one of every part, every event wired, every action, hidden parts and screen size overrides, on a dark theme
function everything(): Node {
  const second = createNode("page", { props: { name: "Second" } });
  second.links = [linkTo(BACK, "after-delay", "instant", 800)];
  const kinds = DEFINITIONS.filter((d) => d.level !== "template" && d.level !== "page");
  const wire = (n: Node) => {
    const d = DEFINITIONS.find((x) => x.kind === n.kind)!;
    n.links = triggers(d).map((t) => linkTo(second.id, t, "instant", 50));
    return n;
  };
  const target = build("badge", { hidden: true });
  target.at = { tablet: { hidden: false, place: { x: 0.2, y: 0.3 } }, phone: { place: { x: 0.1, y: 0.9 } } };
  target.place = { x: 0.5, y: 0.5 };
  const driver = build("button");
  driver.links = ACTIONS.filter((a) => a !== "navigate").map((a) => action(a === "overlay" ? second.id : a === "close" ? "" : target.id, "press", a));
  const items = kinds.filter((d) => isPart(d.level)).map((d) => ({ ...wire(build(d.kind, d.kind === "text" ? { effect: "glitch" } : {})), place: { x: 0.4, y: 0.6 } }));
  const page = createNode("page", {
    slots: {
      background: kinds.filter((d) => d.level === "background").map((d) => build(d.kind)),
      blocks: kinds.filter((d) => d.level === "block").map((d) => wire(build(d.kind, d.kind === "section" ? { layout: "free" } : {}))),
      items: [...items, target, driver],
    },
  });
  second.slots.items = [{ ...build("text"), place: { x: 0.5, y: 0.5 } }];
  return createNode("template", { props: { scheme: "dark", accent: "#123456" }, slots: { pages: [page, second], components: [] } });
}

const silent = (n: Node): Node => ({
  ...n,
  sounds: {},
  slots: Object.fromEntries(Object.entries(n.slots).map(([k, v]) => [k, v.map(silent)])),
});

const HOSTILE = '"}</p>{alert(1)}<p>{"';

// a crafted design file, read the way the studio reads one, with code where text, ids and choices belong
const hostile = () =>
  parseDoc({
    version: 3,
    root: {
      id: 'x"]);alert(1);//',
      kind: "template",
      props: { accent: `#fff"; alert(1); "`, scheme: "dark" },
      slots: {
        pages: [
          {
            id: '`;alert(1);`',
            kind: "page",
            props: { name: HOSTILE },
            slots: {
              items: [
                {
                  id: "${alert(1)}",
                  kind: "button",
                  props: { label: HOSTILE, variant: '"/>{alert(1)}', size: "md" },
                  place: { x: "1);alert(1)//", y: 0.5 },
                  links: [{ id: "l", trigger: "press", to: "${alert(1)}", action: "shake", delay: "1);alert(1)//" }],
                },
                { id: "t", kind: "text", props: { content: HOSTILE, style: "alert(1)", size: "xl" }, place: { x: 0.5, y: 0.5 } },
              ],
            },
          },
        ],
      },
    },
  }).root;

describe("exportCode", () => {
  it("writes every part studio can render", () => {
    expect(() => exportCode(everything())).not.toThrow();
  });

  it("writes code that type-checks and lints against the real components", async () => {
    const free = [everything(), hostile(), ...TEMPLATES.map((t) => silent(t.make()))].map((root) => exportCode(root)!);
    const pro = TEMPLATES.map((t) => exportCode(t.make(), true)!);
    for (const code of [...free, ...pro]) {
      expect(typeErrors(code)).toEqual([]);
      expect(await lintErrors(code)).toEqual([]);
    }
  }, 180_000);

  it("never lets text from a design out of its string", () => {
    const code = exportCode(hostile())!;
    expect(identifiers(code).has("alert")).toBe(false);
    expect(code).toContain(JSON.stringify(HOSTILE));
  });

  it("refuses a site with pro parts", () => {
    const button = build("button");
    button.sounds = { press: "click" };
    const root = createNode("template", { slots: { pages: [createNode("page", { slots: { items: [button] } })] } });
    expect(exportCode(root)).toBeNull();
  });

  it("writes sounds for pro buyers, and only sounds pro knows", () => {
    const button = build("button");
    button.sounds = { press: "click", hover: '"); alert(1); ("' };
    const root = createNode("template", { slots: { pages: [createNode("page", { slots: { items: [button] } })] } });
    const code = exportCode(root, true)!;
    expect(code).toContain('playSound(SOUNDS["click"]);');
    expect(code).toContain("@pixel-ui-pro/sound");
    expect(identifiers(code).has("alert")).toBe(false);
  });

  it("writes smaller screens only where they differ", () => {
    const code = exportCode(everything())!;
    expect(code).toContain("min-[600px]:max-[1100px]:left-[20%]");
    expect(code).toContain("min-[600px]:max-[1100px]:visible");
    expect(code).toContain("max-[600px]:top-[90%]");
  });
});

describe("proParts", () => {
  it("only finds sound in the templates", () => {
    for (const t of TEMPLATES) expect(proParts(t.make())).toEqual(["sound"]);
  });

  it("counts a sound as pro", () => {
    const button = build("button");
    button.sounds = { press: "click" };
    expect(proParts(createNode("template", { slots: { pages: [createNode("page", { slots: { items: [button] } })] } }))).toEqual(["sound"]);
  });
});
