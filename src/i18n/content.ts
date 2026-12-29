import { useMemo } from 'react';
import { about, askPrompt as baseAskPrompt, askQuestions, hero, proofCards, services, SITE, type Service } from '@/data/content';
import { details as baseDetails, type Details } from '@/data/projectDetails';
import { projects as baseProjects, type Project } from '@/data/projects';
import { useLang, type Lang } from './index';
import { fr } from './content.fr';
import { ru } from './content.ru';

/** The translated parts of the long copy. Everything not listed here (links, images, tags that are tool names) stays as it is in /data. */
export interface ContentOverlay {
  hero: { title: [string, string]; sub: string };
  /** The words of the sentence between the projects and the services, row by row; the photographs keep their places. */
  manifesto: string[][];
  services: Record<string, { title: string; problem: string; detail: string; tags: string[] }>;
  about: {
    title: [string, string];
    intro: [string, string];
    blocks: Record<string, string[]>;
    stats: [string, string, string];
  };
  askQuestions: string[];
  proofCards: { field: string; back: string; by: string }[];
  askPrompt: (site: string) => string;
  projects: Record<string, { context: string; short: string; desc: string; tags?: string[]; image?: string; landing?: string[]; figures?: Array<[string, string]> }>;
  details: Record<string, { role: string; why: string; built: string; result?: string; stack: Array<[string, string]>; features?: Array<string | [string, string]>; how?: string[]; audience?: string; captions?: string[] }>;
}

const overlays: Partial<Record<Lang, ContentOverlay>> = { fr, ru };

export type LocalContent = {
  hero: { title: string[]; sub: string };
  manifesto: string[][] | null;
  services: Service[];
  about: typeof about;
  askQuestions: string[];
  proofCards: typeof proofCards;
  askPrompt: string;
  projects: Project[];
  details: Record<string, Details>;
};

function build(lang: Lang): LocalContent {
  const o = overlays[lang];
  if (!o) {
    return { hero, manifesto: null, services, about, askQuestions, proofCards, askPrompt: baseAskPrompt, projects: baseProjects, details: baseDetails };
  }
  return {
    hero: o.hero,
    manifesto: o.manifesto,
    services: services.map((s) => ({ ...s, ...o.services[s.id] })),
    about: {
      ...about,
      title: o.about.title,
      intro: o.about.intro,
      blocks: about.blocks.map((b) => ({ ...b, paragraphs: o.about.blocks[b.id] ?? b.paragraphs })),
      stats: about.stats.map((s, i) => ({ ...s, label: o.about.stats[i] ?? s.label })),
    },
    askQuestions: o.askQuestions,
    proofCards: proofCards.map((c, i) => ({ ...c, ...o.proofCards[i] })),
    askPrompt: o.askPrompt(SITE),
    projects: baseProjects.map((p) => ({ ...p, ...o.projects[p.slug] })),
    details: Object.fromEntries(
      Object.entries(baseDetails).map(([slug, d]) => {
        const t = o.details[slug];
        if (!t) return [slug, d];
        return [
          slug,
          {
            ...d,
            role: t.role,
            why: t.why,
            built: t.built,
            result: t.result,
            stack: t.stack,
            features: t.features ?? d.features,
            how: t.how ?? d.how,
            audience: t.audience ?? d.audience,
            gallery: d.gallery?.map((g, i) => ({ ...g, caption: t.captions?.[i] ?? g.caption })),
          },
        ];
      }),
    ),
  };
}

/** The site's copy in the current language. English is the data itself; French and Russian are overlays on top of it. */
export function useContent(): LocalContent {
  const { lang } = useLang();
  return useMemo(() => build(lang), [lang]);
}
