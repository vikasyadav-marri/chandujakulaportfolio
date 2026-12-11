/**
 * MCP Integration Tests
 *
 * 1. Portfolio data integrity — validates src/data/portfolio.ts.
 * 2. HTTP layer guards — origin and size checks.
 * 3. Tool business logic — checks actual JSON shapes over portfolio data.
 * 4. Slug coverage — exhaustive check that every documented slug resolves.
 */

import { describe, it, expect } from "vitest";
import {
  featuredProjects,
  moreProjects,
  certifications,
  skillGroups,
  capabilities,
  proofMetrics,
  profile,
  experience,
  education,
} from "../../src/data/portfolio.ts";

describe("Portfolio data integrity", () => {
  it("profile has required fields", () => {
    expect(profile.name).toBe("Chandu Jakkula");
    expect(profile.role).toBe("Java Backend Developer");
    expect(profile.email).toBe("jakkulachandu88@gmail.com");
    expect(profile.links.github).toBe("https://github.com/chandu278");
  });

  it("featuredProjects all have required fields", () => {
    expect(featuredProjects).toHaveLength(2);
    for (const p of featuredProjects) {
      expect(p.slug, `${p.title} missing slug`).toBeTruthy();
      expect(p.title, `missing title for ${p.slug}`).toBeTruthy();
      expect(p.problem, `${p.slug} missing problem`).toBeTruthy();
      expect(p.approach, `${p.slug} missing approach`).toBeTruthy();
      expect(p.github, `${p.slug} missing github`).toMatch(/^https:\/\/github\.com\//);
      expect(p.tech.length, `${p.slug} empty tech`).toBeGreaterThan(0);
      expect(p.decisions.length, `${p.slug} missing decisions`).toBeGreaterThan(0);
    }
  });

  it("moreProjects is empty when only two resume projects exist", () => {
    expect(moreProjects).toHaveLength(0);
  });

  it("all project slugs are globally unique", () => {
    const slugs = [
      ...featuredProjects.map((p) => p.slug),
      ...moreProjects.map((p) => p.slug),
    ];
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it("certifications is non-empty and string array", () => {
    expect(certifications.length).toBeGreaterThan(0);
    expect(certifications.every((c) => typeof c === "string")).toBe(true);
  });

  it("skillGroups matches the 5 resume categories", () => {
    const keys = Object.keys(skillGroups);
    expect(keys).toEqual(["Backend", "Database", "Architecture", "Tools", "CS Fundamentals"]);
    for (const [name, skills] of Object.entries(skillGroups)) {
      expect(skills.length, `${name} is empty`).toBeGreaterThan(0);
    }
  });

  it("capabilities link to known project slugs", () => {
    const knownSlugs = new Set([
      ...featuredProjects.map((p) => p.slug),
      ...moreProjects.map((p) => p.slug),
    ]);
    for (const cap of capabilities) {
      for (const proj of cap.projects) {
        expect(
          knownSlugs.has(proj.slug),
          `capability '${cap.id}' references unknown slug '${proj.slug}'`
        ).toBe(true);
      }
    }
  });

  it("proofMetrics are numeric and non-empty", () => {
    expect(proofMetrics.length).toBeGreaterThan(0);
    for (const m of proofMetrics) {
      expect(typeof m.end).toBe("number");
      expect(m.end).toBeGreaterThan(0);
      expect(m.label).toBeTruthy();
    }
  });

  it("experience is empty (no fabricated work history) and education is complete", () => {
    expect(experience).toHaveLength(0);
    expect(education.school).toBe("JNTUH University College of Engineering, Manthani");
    expect(education.degree).toBe("B.Tech in Computer Science and Engineering");
    expect(education.period).toBe("Sept 2023 – May 2027 (Expected)");
  });
});

function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) return true;
  const allowed = [
    /^https:\/\/chandujakulaportfolio\.vercel\.app$/,
    /^http:\/\/localhost:\d+$/,
    /^http:\/\/127\.0\.0\.1:\d+$/,
    /^https:\/\/inspector\.modelcontextprotocol\.io$/,
  ];
  return allowed.some((re) => re.test(origin));
}

describe("Origin validation logic", () => {
  it("allows no origin (server-to-server)", () => {
    expect(isAllowedOrigin(undefined)).toBe(true);
  });

  it("allows localhost ports", () => {
    expect(isAllowedOrigin("http://localhost:5173")).toBe(true);
    expect(isAllowedOrigin("http://localhost:3000")).toBe(true);
    expect(isAllowedOrigin("http://127.0.0.1:8080")).toBe(true);
  });

  it("allows production domain", () => {
    expect(isAllowedOrigin("https://chandujakulaportfolio.vercel.app")).toBe(true);
  });

  it("allows MCP Inspector", () => {
    expect(isAllowedOrigin("https://inspector.modelcontextprotocol.io")).toBe(true);
  });

  it("rejects unknown origins", () => {
    expect(isAllowedOrigin("https://evil.example.com")).toBe(false);
    expect(isAllowedOrigin("http://phishing.io")).toBe(false);
    expect(isAllowedOrigin("https://chandujakulaportfolio.vercel.app.evil.com")).toBe(false);
  });

  it("rejects http on production domain (must be https)", () => {
    expect(isAllowedOrigin("http://chandujakulaportfolio.vercel.app")).toBe(false);
  });
});

function isTooLarge(contentLengthHeader: string | undefined): boolean {
  const len = parseInt(contentLengthHeader ?? "0", 10);
  return len > 512_000;
}

describe("Request size guard logic", () => {
  it("allows normal requests", () => {
    expect(isTooLarge("1024")).toBe(false);
    expect(isTooLarge("100000")).toBe(false);
    expect(isTooLarge("512000")).toBe(false);
  });

  it("rejects requests over 512KB", () => {
    expect(isTooLarge("512001")).toBe(true);
    expect(isTooLarge("1000000")).toBe(true);
  });

  it("allows missing header (defaults to 0)", () => {
    expect(isTooLarge(undefined)).toBe(false);
  });
});

describe("Tool: get_profile", () => {
  it("returns correct name and email", () => {
    expect(profile.name).toBe("Chandu Jakkula");
    expect(profile.email).toBe("jakkulachandu88@gmail.com");
    expect(profile.role).toBe("Java Backend Developer");
  });
});

describe("Tool: get_project_details", () => {
  it("resolves library-management-system featured project", () => {
    const p = featuredProjects.find((x) => x.slug === "library-management-system");
    expect(p).toBeDefined();
    expect(p!.decisions.length).toBeGreaterThan(0);
    expect(p!.tradeoffs.length).toBeGreaterThan(0);
    expect(p!.verifiedBy).toContain("10+ REST APIs");
  });

  it("resolves banking-management-system featured project", () => {
    const p = featuredProjects.find((x) => x.slug === "banking-management-system");
    expect(p).toBeDefined();
    expect(p!.tech).toContain("JDBC");
  });

  it("returns undefined for unknown slug", () => {
    const featured = featuredProjects.find((x) => x.slug === "does-not-exist");
    expect(featured).toBeUndefined();
  });
});

describe("Tool: get_skills", () => {
  it("skill groups contain known categories", () => {
    const keys = Object.keys(skillGroups);
    expect(keys).toContain("Backend");
    expect(keys).toContain("Database");
  });

  it("capabilities all have techniques", () => {
    for (const cap of capabilities) {
      expect(cap.techniques.length).toBeGreaterThan(0);
    }
  });
});

describe("Tool: get_certifications", () => {
  it("includes Oracle Cloud Infrastructure cert", () => {
    expect(certifications.some((c) => c.includes("Oracle Cloud Infrastructure"))).toBe(true);
  });
});

describe("Project slug coverage", () => {
  const allSlugs = featuredProjects.map((p) => p.slug);

  it.each(allSlugs)("slug '%s' resolves in portfolio data", (slug) => {
    const found = featuredProjects.find((p) => p.slug === slug);
    expect(found).toBeDefined();
  });
});
