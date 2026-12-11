/**
 * Integration order — static source assertions on App.tsx.
 * The banner sits between the engineering showcases and education/credentials,
 * and stays unnumbered.
 */

// @vitest-environment node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const appSource = readFileSync(resolve(process.cwd(), "src/App.tsx"), "utf8");

/** Section components are imported by App; each owns its reachable id. */
const SECTION_ID_FILES: [string, string][] = [
  ["hero", "Hero.tsx"],
  ["proof", "ProofStrip.tsx"],
  ["work", "FeaturedWork.tsx"],
  ["engineering", "Engineering.tsx"],
  ["experience", "Experience.tsx"],
  ["skills", "Skills.tsx"],
  ["about", "About.tsx"],
  ["contact", "Contact.tsx"],
];

describe("App section order", () => {
  it("renders the banner between Evidence and Experience", () => {
    const evidenceAt = appSource.indexOf("<Evidence />");
    const bannerAt = appSource.indexOf("<Banner />");
    const experienceAt = appSource.indexOf("<Experience />");
    expect(evidenceAt).toBeGreaterThan(-1);
    expect(bannerAt).toBeGreaterThan(evidenceAt);
    expect(experienceAt).toBeGreaterThan(bannerAt);
  });

  it("keeps the banner unnumbered and pointing at the education/credentials section", () => {
    const bannerSource = readFileSync(resolve(process.cwd(), "src/components/Banner.tsx"), "utf8");
    expect(bannerSource).not.toMatch(/<section[^>]*\sid=/);
    expect(bannerSource).toContain("bannerContent.ctaHref");
    expect(bannerSource).toContain('from "../lib/bannerStars.ts"');
    expect(bannerSource).not.toContain("<canvas");
  });

  it("reads the banner stars through the tested deterministic helper", () => {
    const starsSource = readFileSync(resolve(process.cwd(), "src/lib/bannerStars.ts"), "utf8");
    expect(starsSource).toContain("export const FAR_STARS = seededStars(");
    expect(starsSource).toContain("export const NEAR_STARS = seededStars(");
  });

  it("keeps every reachable section id owned by its real component", () => {
    for (const [id, file] of SECTION_ID_FILES) {
      const source = readFileSync(resolve(process.cwd(), "src/components", file), "utf8");
      expect(source, `${file} must own the "${id}" section id`).toContain(`id="${id}"`);
    }
  });
});
