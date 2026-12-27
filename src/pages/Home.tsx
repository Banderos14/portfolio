import { AskDock } from '@/components/AskDock';
import { About } from '@/components/About';
import { AskAI } from '@/components/AskAI';
import { Cases } from '@/components/Cases';
import { Contact } from '@/components/Contact';
import { Finale } from '@/components/Finale';
import { Footer } from '@/components/Footer';
import { Hero } from '@/components/Hero';
import { Manifesto } from '@/components/Manifesto';
import { Proof } from '@/components/Proof';
import { Reel } from '@/components/Reel';
import { Services } from '@/components/Services';
import { WorkStage } from '@/components/WorkStage';

/**
 * The page is a stack of sections with different backgrounds. The hero is sticky, so
 * everything after it slides over: white reel word, dark cases, back to white (manifesto, services, about), fruit colour (ask), a stage that flips to the fruit colour at the question box and to dark at the form, and a fixed footer uncovered as the stage scrolls away.
 */
export default function Home() {
  return (
    <main>
      <AskDock />
      <Hero />
      <Reel />
      <WorkStage>
        <Cases />
        <Manifesto />
        <Services />
      </WorkStage>
      <About />
      <Finale>
        <Proof />
        <AskAI />
        <Contact />
      </Finale>
      <Footer />
    </main>
  );
}
