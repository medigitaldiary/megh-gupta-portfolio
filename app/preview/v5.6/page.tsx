import type { Metadata } from "next";
import { AboutStory } from "@/components/about-story";
import { ExperienceRoadmap } from "@/components/experience-roadmap";
import { FooterSky } from "@/components/footer-sky";
import { Hero } from "@/components/hero";
import { Nav } from "@/components/nav";
import { SelectedWorkShelf } from "@/components/selected-work-shelf";

export const metadata: Metadata = {
  title: "Portfolio v5.6 · three-city story strip",
  description:
    "Preview of v5.5 with a new About fold: one strip through Lucknow, Goa and Bangalore that you can play with.",
  robots: { index: false, follow: false },
};

// v5.5 with the About fold swapped for a story strip: Lucknow, Goa, Bangalore,
// built from Megh's own prototype. v5.5 keeps the bento row.
// Rhythm: light, pine, light, light, sky.
export default function PortfolioV56Preview() {
  return (
    <div className="fold-flow">
      <Nav hide={["lab", "writing"]} wide resume={false} github chip="roles" />
      <main id="main">
        {/* Fold 1: hook. Who is this and why keep scrolling? */}
        <Hero
          link="travel"
          wide
          threeLine
          resume
          leadOut={{ href: "#experience", label: "Where I have done it" }}
        />
        {/* Fold 2: trajectory. Where has this person been? */}
        <ExperienceRoadmap
          timeline="bar"
          flow={{
            index: "01",
            tone: "pine",
            workLink: { direction: "down", label: "Here is what shipped" },
          }}
        />
        {/* Fold 3: proof. What have they shipped, with numbers? */}
        <SelectedWorkShelf
          mark="row"
          flow={{
            index: "02",
            leadOut: { href: "#about", label: "The person behind the work" },
          }}
        />
        {/* Fold 4: person. Would I want to work with them? */}
        <AboutStory
          flow={{
            leadOut: { href: "#connect", label: "Say hello" },
          }}
        />
      </main>
      {/* CTA: action. How do I reach them? */}
      <FooterSky wide weather />
    </div>
  );
}
