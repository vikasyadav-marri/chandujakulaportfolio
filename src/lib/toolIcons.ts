/**
 * Brand marks for technologies used in this portfolio.
 *
 * Source of truth for which technologies exist is src/data/portfolio.ts
 * (skillGroups + project tech). Icons come from simple-icons as named,
 * tree-shakeable imports — only the marks listed here are bundled.
 *
 * A technology without an available brand mark deliberately falls back to a
 * text-only presentation in ToolChip; do not add icons for skills the
 * portfolio does not claim.
 */

import {
  siApachemaven,
  siGit,
  siGithub,
  siHibernate,
  siIntellijidea,
  siMysql,
  siOpenjdk,
  siPostman,
  siSpringboot,
} from "simple-icons";

export interface ToolIcon {
  /** Canonical brand title reported by simple-icons. */
  title: string;
  /** SVG path data for a 24x24 viewBox. */
  path: string;
}

/** Normalize a display name ("Spring Boot") to a lookup key ("springboot"). */
export function normalizeToolName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, "");
}

const ICONS: Record<string, ToolIcon> = {
  java: { title: siOpenjdk.title, path: siOpenjdk.path },
  springboot: { title: siSpringboot.title, path: siSpringboot.path },
  springdatajpahibernate: { title: siHibernate.title, path: siHibernate.path },
  hibernate: { title: siHibernate.title, path: siHibernate.path },
  mysql: { title: siMysql.title, path: siMysql.path },
  git: { title: siGit.title, path: siGit.path },
  github: { title: siGithub.title, path: siGithub.path },
  maven: { title: siApachemaven.title, path: siApachemaven.path },
  postman: { title: siPostman.title, path: siPostman.path },
  intellijidea: { title: siIntellijidea.title, path: siIntellijidea.path },
};

/** Look up a brand mark by display name ("Spring Boot", "MySQL"). */
export function getToolIcon(name: string): ToolIcon | undefined {
  return ICONS[normalizeToolName(name)];
}
