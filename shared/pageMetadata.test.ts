import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applyPageMetadata } from "./pageMetadata";

const template = readFileSync(
  new URL("../client/index.html", import.meta.url),
  "utf8"
);
describe("primary page metadata", () => {
  it("preserves the approved portfolio metadata", () => {
    expect(applyPageMetadata(template, "/")).toBe(template);
  });
  it("sets initial title, description and sharing copy for transcription", () => {
    const html = applyPageMetadata(template, "/transcribe");
    expect(html).toContain(
      "<title>Speech to Text — Emmanuel Creative Portfolio</title>"
    );
    expect(
      html.match(/Speech to Text — Emmanuel Creative Portfolio/g)
    ).toHaveLength(3);
    expect(
      html.match(/Record or upload audio and turn it into a transcript/g)
    ).toHaveLength(3);
    expect(html).toContain("speech to text, audio transcription");
    expect(html).toContain('src="/src/main.tsx"');
  });
});
