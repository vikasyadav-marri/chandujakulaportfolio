import { ArrowUpRight, FileText, Github, Linkedin } from "lucide-react";
import { footerContent, navLinks, profile } from "../data/portfolio.ts";
import { useIntro } from "../hooks/introContext.ts";

/*
 * Footer — the cinematic close. Three zones (brand + channels, navigation,
 * contact info), a large serif-italic watermark built from the owner's name
 * (decorative, aria-hidden, clipped — never a layout hazard), and the
 * preserved bottom bar: the replay button (existing intro replay mechanism,
 * not a second implementation) and back-to-top.
 */
export function Footer() {
  const { replay, hasIntro } = useIntro();

  return (
    <footer className="relative z-10 overflow-hidden border-t border-line bg-ink">
      <div className="mx-auto max-w-6xl px-6 pt-16 pb-10 md:pt-20">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand + channels */}
          <div className="md:col-span-5">
            <p className="font-display text-lg font-bold text-paper">{profile.name}</p>
            <p className="mt-1 font-mono text-xs uppercase tracking-[0.18em] text-muted">
              {profile.role} · {profile.location}
            </p>
            <ul className="mt-6 flex flex-wrap gap-3">
              <li>
                <a
                  href={profile.links.github}
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:text-accent"
                >
                  <Github size={14} aria-hidden="true" /> GitHub
                </a>
              </li>
              <li>
                <a
                  href={profile.links.linkedin}
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:text-accent"
                >
                  <Linkedin size={14} aria-hidden="true" /> LinkedIn
                </a>
              </li>
              <li>
                <a
                  href={profile.links.resume}
                  download
                  className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-muted transition-colors hover:text-accent"
                >
                  <FileText size={14} aria-hidden="true" /> Resume (PDF)
                </a>
              </li>
            </ul>
            <p className="mt-6 text-base leading-relaxed text-muted">
              {footerContent.tagline}
            </p>
          </div>

          {/* Navigation */}
          <nav aria-label="Footer" className="md:col-span-4">
            <p className="eyebrow">Explore</p>
            <ul className="mt-4 space-y-2.5">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-base transition-colors hover:text-accent"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="/mcp"
                  className="inline-flex items-center gap-1.5 text-base transition-colors hover:text-accent"
                >
                  MCP Playground <ArrowUpRight size={13} aria-hidden="true" />
                </a>
              </li>
            </ul>
          </nav>

          {/* Contact info */}
          <div className="md:col-span-3">
            <p className="eyebrow">Contact</p>
            <ul className="mt-4 space-y-2.5">
              <li>
                <a
                  href={`mailto:${profile.email}`}
                  className="break-all text-base transition-colors hover:text-accent"
                >
                  {profile.email}
                </a>
              </li>
              <li>
                <a
                  href={profile.phoneHref}
                  className="text-base transition-colors hover:text-accent"
                >
                  {profile.phone}
                </a>
              </li>
              <li>
                <p className="text-base text-muted">{profile.openTo}</p>
              </li>
              <li>
                <p className="font-mono text-xs tracking-[0.08em] text-muted">
                  Based in {profile.location}
                </p>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Watermark — two stacked lines of ~22vw serif italic; clipped by the
          footer's overflow-hidden so it can never cause horizontal scroll. */}
      <div aria-hidden="true" className="pointer-events-none -mt-6 select-none">
        <p className="text-center font-serif italic leading-[0.82] text-[18vw] text-transparent [-webkit-background-clip:text] [background-clip:text] [background-image:linear-gradient(to_bottom,rgba(244,242,237,0.09),transparent)]">
          {profile.watermark[0]}
        </p>
        <p className="text-center font-serif italic leading-[0.82] text-[18vw] text-transparent [-webkit-background-clip:text] [background-clip:text] [background-image:linear-gradient(to_bottom,rgba(244,242,237,0.05),transparent)]">
          {profile.watermark[1]}
        </p>
      </div>

      <div className="relative z-10 border-t border-line bg-ink/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-6 py-6 font-mono text-xs text-muted md:flex-row md:items-center md:justify-between">
          <p>
            © {footerContent.copyrightYear} {profile.name} · {profile.role}
          </p>
          <div className="flex items-center gap-5">
            {hasIntro && (
              <button
                type="button"
                onClick={replay}
                className="uppercase tracking-[0.18em] transition-colors hover:text-accent"
              >
                Replay intro
              </button>
            )}
            <a
              href="#hero"
              className="uppercase tracking-[0.18em] transition-colors hover:text-accent"
            >
              Back to top ↑
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
