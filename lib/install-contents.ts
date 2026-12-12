type Item = { name: string; files: { path: string; target?: string }[]; dependencies?: string[]; registryDependencies?: string[] };
export type InstallContents = { files: string[]; packages: string[] };

// every file and package an install adds, following the items it depends on
export function installContents(name: string, items: Item[]): InstallContents | null {
  const files = new Set<string>();
  const packages = new Set<string>();
  const visit = (want: string) => {
    const item = items.find((i) => i.name === want);
    if (!item) return false;
    for (const file of item.files) files.add((file.target ?? file.path).replace(/^@ui\//, "components/ui/").replace(/^@lib\//, "lib/"));
    item.dependencies?.forEach((p) => packages.add(p));
    item.registryDependencies?.forEach((dep) => {
      const next = dep.split("/").at(-1)!.replace(/\.json$/, "");
      if (!visit(next)) throw new Error(`${want} depends on ${dep}, which is not ours`);
    });
    return true;
  };
  return visit(name) ? { files: [...files], packages: [...packages] } : null;
}
