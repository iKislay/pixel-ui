export type Run = { text: string; as?: "link" | "bold" };

// [words] become a link and **words** bold; anything unmatched stays as written
export const runs = (source: string): Run[] =>
  source
    .split(/(\[[^[\]]+\]|\*\*[^*]+\*\*)/)
    .filter(Boolean)
    .map((part) =>
      part.startsWith("**") && part.endsWith("**") && part.length > 4
        ? { text: part.slice(2, -2), as: "bold" }
        : part.startsWith("[") && part.endsWith("]") && part.length > 2
          ? { text: part.slice(1, -1), as: "link" }
          : { text: part },
    );
