export type Block = {
  id: string;
  entry: string;
  fields: Record<string, string>;
  sound?: string;
  link: "stack" | "flow";
  linkSound?: string;
};

export function chains(blocks: Block[]) {
  const out: Block[][] = [];
  blocks.forEach((b, i) => {
    if (i > 0 && blocks[i - 1].link === "flow") out[out.length - 1].push(b);
    else out.push([b]);
  });
  return out;
}
