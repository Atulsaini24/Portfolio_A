"use client";

import dynamic from "next/dynamic";
import { SiteProvider } from "@/lib/site-context";
import { Cursor } from "./Cursor";
import { Loader } from "./Loader";
import { Nav } from "./Nav";
import { Hero } from "./hero/Hero";
import { About } from "./sections/About";
import { Work } from "./sections/Work";
import { ToolsGlobe } from "./tools/ToolsGlobe";
import { Contact } from "./sections/Contact";
import { VelocityMarquee } from "./VelocityMarquee";

// Split out of the first download: the game sits far down the page, and the two overlays only matter
// once someone opens them. The game still renders on the server so its #play anchor exists.
const FlappyRaven = dynamic(() => import("./sections/FlappyRaven").then((m) => m.FlappyRaven));
const AskAtul = dynamic(() => import("./ask/AskAtul").then((m) => m.AskAtul), { ssr: false });
const QuickView = dynamic(() => import("./QuickView").then((m) => m.QuickView), { ssr: false });

export default function Portfolio() {
  return (
    <SiteProvider>
      <Loader />
      <Cursor />
      <Nav />
      <main>
        <Hero />
        <div className="bands">
          <VelocityMarquee className="band-lime" baseVelocity={-2.5} items={["ORCA", "Tandem", "Cutline", "MoneyMate", "Warren"]} />
          <VelocityMarquee className="band-ink" baseVelocity={2} items={["TypeScript", "Python", "Go", "WebGL", "CRDTs", "PostgreSQL", "LLMs"]} />
        </div>
        <About />
        <Work />
        <ToolsGlobe />
        <FlappyRaven />
        <Contact />
      </main>
      <AskAtul />
      <QuickView />
    </SiteProvider>
  );
}
