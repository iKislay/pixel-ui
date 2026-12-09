import { describe, expect, it } from "vitest";
import { zip } from "@/lib/zip";

describe("zip", () => {
  it("writes stored entries a reader can find from the end record", async () => {
    const bytes = new DataView(await zip({ "a.txt": "hello", "b.md": "wörld" }).arrayBuffer());
    const end = bytes.byteLength - 22;
    expect(bytes.getUint32(end, true)).toBe(0x06054b50);
    expect(bytes.getUint16(end + 10, true)).toBe(2);
    const central = bytes.getUint32(end + 16, true);
    expect(bytes.getUint32(central, true)).toBe(0x02014b50);
    // the published crc32 of "hello"
    expect(bytes.getUint32(central + 16, true)).toBe(0x3610a686);
    const second = bytes.getUint32(central + 46 + 5 + 42, true);
    expect(bytes.getUint32(second, true)).toBe(0x04034b50);
    expect(new TextDecoder().decode(new Uint8Array(bytes.buffer, second + 30 + 4, 6))).toBe("wörld");
  });
});
