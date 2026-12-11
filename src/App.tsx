import { Navbar } from "./components/Navbar.tsx";
import { Hero } from "./components/Hero.tsx";
import { ToolMarquee } from "./components/ToolMarquee.tsx";
import { Statement } from "./components/Statement.tsx";
import { ProofStrip } from "./components/ProofStrip.tsx";
import { FeaturedWork } from "./components/FeaturedWork.tsx";
import { MoreProjects } from "./components/MoreProjects.tsx";
import { Engineering } from "./components/Engineering.tsx";
import { Evidence } from "./components/Evidence.tsx";
import { Banner } from "./components/Banner.tsx";
import { Experience } from "./components/Experience.tsx";
import { Skills } from "./components/Skills.tsx";
import { About } from "./components/About.tsx";
import { Contact } from "./components/Contact.tsx";
import { Footer } from "./components/Footer.tsx";
import { ThreadLine } from "./components/ThreadLine.tsx";
import { CinematicIntro } from "./components/intro/CinematicIntro.tsx";
import { useHashScroll } from "./hooks/useHashScroll.ts";
import { useSmoothScroll } from "./hooks/useSmoothScroll.ts";
import { IntroProvider } from "./hooks/useIntro.tsx";
import { moreProjects } from "./data/portfolio.ts";

function App() {
  useSmoothScroll();
  useHashScroll();
  return (
    <IntroProvider>
      <CinematicIntro />
      <a
        href="#work"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:bg-accent focus:px-4 focus:py-2 focus:font-mono focus:text-sm focus:text-accent-ink"
      >
        Skip to work
      </a>
      <Navbar />
      <ThreadLine />
      <main className="relative">
        <Hero />
        <ToolMarquee />
        <Statement />
        <ProofStrip />
        <FeaturedWork />
        {moreProjects.length > 0 && <MoreProjects />}
        <Engineering />
        <Evidence />
        <Banner />
        <Experience />
        <Skills />
        <About />
        <Contact />
      </main>
      <Footer />
    </IntroProvider>
  );
}

export default App;
