/**
 * Résumé asset — verifies that public/resume.pdf is a genuine, linearized PDF
 * carrying Chandu Jakkula's real resume content rather than a placeholder.
 */

// @vitest-environment node
import { readFileSync } from "node:fs";
import { inflateSync } from "node:zlib";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const bytes = readFileSync(resolve(process.cwd(), "public/resume.pdf"));
const size = bytes.byteLength;
const raw = bytes.toString("latin1");
const header = raw.slice(0, 8);
const tail = raw.slice(-64);

const contentStreams: string[] = [];
{
  for (const m of raw.matchAll(/(\d+) 0 obj/g)) {
    const objStart = m.index;
    const dictEnd = raw.indexOf("stream", objStart);
    if (dictEnd === -1) continue;
    let i = dictEnd + "stream".length;
    if (bytes[i] === 0x0d) i++;
    if (bytes[i] === 0x0a) i++;
    const end = raw.indexOf("endstream", i);
    if (end === -1) continue;
    let decoded: string;
    try {
      decoded = inflateSync(bytes.subarray(i, end)).toString("latin1");
    } catch {
      continue;
    }
    if (/\bBT\b/.test(decoded) && /TJ|Tj/.test(decoded)) contentStreams.push(decoded);
  }
}

const lettersOnly = contentStreams.join(" ").replace(/[^A-Za-z]/g, "");

describe("resume.pdf asset", () => {
  it("is a real PDF with a clean header and EOF", () => {
    expect(header.startsWith("%PDF-1.")).toBe(true);
    expect(tail).toContain("%%EOF");
  });

  it("remains linearized (fast-web-view) and declares its page tree", () => {
    expect(raw).toContain("/Linearized 1");
    expect(raw).toMatch(/\/Pages\s+\d+\s+\d+\s+R/);
  });

  it("has a decodable page content stream", () => {
    expect(contentStreams.length).toBeGreaterThanOrEqual(1);
    expect(lettersOnly.length).toBeGreaterThan(1500);
  });

  it("carries Chandu Jakkula's real content, not placeholder text", () => {
    expect(lettersOnly).toContain("ChanduJakkula");
    expect(lettersOnly).toContain("jakkulachandu");
    expect(lettersOnly).toContain("jakkulachandugmailcom");
    expect(lettersOnly).not.toMatch(/placeholder|loremipsum|todo/i);
  });

  it("records the current file identity so swaps force re-verification", () => {
    expect(size).toBe(85_431);
  });
});
