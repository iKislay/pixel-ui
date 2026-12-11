import { describe, expect, it } from "vitest";
import { isPublicAddress, parseMeta } from "@/lib/link-meta";

describe("parseMeta", () => {
  it("reads open graph tags and resolves a relative image", () => {
    const html = `<head><title>Fallback</title>
      <meta content="Tom &amp; Jerry" property="og:title">
      <meta name='description' content='A cat &#39;n mouse'>
      <meta property="og:image" content="/cover.png" /></head>`;
    expect(parseMeta(html, "https://example.com/a/b")).toEqual({
      title: "Tom & Jerry",
      description: "A cat 'n mouse",
      image: "https://example.com/cover.png",
    });
  });

  it("falls back to the title tag and drops non-http images", () => {
    expect(parseMeta(`<title> Hi </title><meta property="og:image" content="javascript:alert(1)">`, "https://x.com")).toEqual({
      title: "Hi",
      description: undefined,
      image: undefined,
    });
  });
});

describe("isPublicAddress", () => {
  it("blocks private, loopback and link local addresses", () => {
    for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "0.0.0.0", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"]) {
      expect(isPublicAddress(ip), ip).toBe(false);
    }
  });

  it("allows public addresses", () => {
    for (const ip of ["8.8.8.8", "172.32.0.1", "2606:4700::1111"]) expect(isPublicAddress(ip), ip).toBe(true);
  });
});
