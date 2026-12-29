import { AskDock } from '@/components/AskDock';
import { About } from '@/components/About';
import { AskAI } from '@/components/AskAI';
import { Cases } from '@/components/Cases';
import { Contact } from '@/components/Contact';
import { Footer } from '@/components/Footer';
import { Hero } from '@/components/Hero';
import { Manifesto } from '@/components/Manifesto';
import { homeTone, PageStage } from '@/components/PageStage';
import { Proof } from '@/components/Proof';
import { Reel } from '@/components/Reel';
import { Services } from '@/components/Services';

/**
 * The hero is sticky, so everything after it slides over: the reel, then one stage for all the rest, whose colour changes as a whole
 * (white, dark for the projects, white, the fruit's colour at the question, dark at the form), and a footer uncovered as it scrolls away.
 */
export default function Home() {
  return (
    <main>
      <AskDock />
      <Hero />
      <Reel />
      <PageStage tone={homeTone}>
        <Cases />
        <Manifesto />
        <Services />
        <About />
        <Proof />
        <AskAI />
        <Contact />
      </PageStage>
      <Footer />
    </main>
  );
}
