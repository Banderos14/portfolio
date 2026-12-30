import { about, EMAIL, hero, services, SITE, socials } from '../data/content';
import { details } from '../data/projectDetails';
import { projects, type Project } from '../data/projects';
import { terms } from '../i18n/terms';

// The site as plain text. Google runs the page's script, most AI assistants do not: they read the file the server sends, and without this
// it is empty. The build (vite.config.ts) puts these words into every page and writes llms.txt from them. Visitors never see them: the page
// hides them before it paints, and React takes their place. They come from the same data as the page itself, so the two cannot disagree.

const NAME = 'Anton Shyshenko';
/** The same name in Cyrillic: from Ukrainian, and the way it is written in Russian. */
const NAME_CYRILLIC = ['Антон Шишенко', 'Антон Шышенко'];
const ROLE = 'Full-stack engineer, frontend-focused';
const PERSON = `${SITE}/#person`;
const WEBSITE = `${SITE}/#website`;

const safe = (words: string) => words.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const p = (words: string) => `<p>${safe(words)}</p>`;
const lines = (words: string) => words.split('\n').map(p).join('');
const list = (items: string[]) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;
const link = (href: string, words: string) => `<a href="${safe(href)}">${safe(words)}</a>`;
const picture = (src: string, alt: string) => `<img src="${safe(src)}" alt="${safe(alt)}" loading="lazy" width="640">`;

const projectLine = (project: Project) => `${link(`/works/${project.slug}`, project.title)} (${project.year}, ${safe(project.status)}): ${safe(project.short)}`;
const toolsLine = (group: (typeof about.groups)[number]) => `${group.label}: ${group.items.map((item) => item.name).join(', ')}`;
const toolGroups = about.groups.filter((group) => group.label !== 'Communication');
const menu = `<nav>${link('/', NAME)} · ${link('/works', 'Work')} · ${link('/wish', 'Wish')} · ${link('/terms', 'Privacy and Terms')}</nav>`;
const contact = `<h2>Contact</h2>${list([link(`mailto:${EMAIL}`, EMAIL), ...socials.map((s) => link(s.href, s.label))])}`;

function home() {
  return [
    `<h1>${NAME}</h1>`,
    p(hero.title.join(' ')),
    p(hero.sub),
    picture('/img/portrait-md.webp', `${NAME}, full-stack engineer`),
    `<h2>About ${NAME}</h2>`,
    p(about.intro),
    ...about.blocks.map((block) => `<h3>${safe(block.title)}</h3>${block.paragraphs.map(p).join('')}`),
    list(about.stats.map((s) => safe(`${s.value}${s.suffix} ${s.label}`))),
    '<h2>Projects</h2>',
    list(projects.map(projectLine)),
    '<h2>What I do</h2>',
    ...services.map((s) => `<h3>${safe(s.title)}</h3>${p(s.detail)}`),
    '<h2>Tools</h2>',
    list(toolGroups.map((group) => safe(toolsLine(group)))),
    contact,
  ].join('\n');
}

function work() {
  const each = projects.map((project) => `<h2>${link(`/works/${project.slug}`, project.title)}</h2>${p(`${project.year}. ${project.status}. ${project.context}.`)}${p(project.desc)}`);
  return [`<h1>Projects of ${NAME}</h1>`, ...each].join('\n');
}

function one(project: Project) {
  const more = details[project.slug];
  const addresses = [project.live && link(project.live, `${project.title}: the live site`), project.github && link(project.github, `${project.title}: the code on GitHub`)];
  return [
    `<h1>${safe(project.title)}</h1>`,
    p(`A project by ${NAME}, ${project.year}. ${project.context}. ${project.status}.${more ? ` Role: ${more.role}.` : ''}`),
    picture(project.image, `${project.title}, a project by ${NAME}`),
    p(project.desc),
    more && `<h2>Why</h2>${lines(more.why)}<h2>How it is built</h2>${lines(more.built)}`,
    more?.result && `<h2>Result</h2>${lines(more.result)}`,
    more?.features && `<h2>What it can do</h2>${list(more.features.map((f) => safe(typeof f === 'string' ? f : `${f[0]}: ${f[1]}`)))}`,
    more && `<h2>Tools</h2>${list(more.stack.map(([tool, job]) => safe(`${tool}: ${job}`)))}`,
    list(addresses.filter((a): a is string => !!a)),
  ]
    .filter(Boolean)
    .join('\n');
}

function privacy() {
  const { title, updated, sections } = terms.en;
  const words = (part: string) => part.replace(/\{email\}/g, EMAIL);
  const text = sections.map((s) => `<h2>${safe(s.title)}</h2>${s.parts.map((part) => (typeof part === 'string' ? p(words(part)) : list(part.map((item) => safe(words(item)))))).join('')}`);
  return [`<h1>${safe(title)}</h1>`, p(updated), ...text].join('\n');
}

/** The words of one page, ready to stand in its file. `line` is what the page says of itself in search results. */
export function plainPage(path: string, title: string, line: string): string {
  const project = projects.find((x) => path === `/works/${x.slug}`);
  const words = project ? one(project) : path === '/' ? home() : path === '/works' ? work() : path === '/terms' ? privacy() : `<h1>${safe(title)}</h1>${p(line)}`;
  return `<div class="plain">${menu}<main>${words}</main></div>`;
}

const person = {
  '@type': 'Person',
  '@id': PERSON,
  name: NAME,
  alternateName: NAME_CYRILLIC,
  givenName: 'Anton',
  familyName: 'Shyshenko',
  jobTitle: ROLE,
  description: hero.sub,
  url: `${SITE}/`,
  image: { '@type': 'ImageObject', url: `${SITE}/img/portrait.webp`, width: 2560, height: 1706, caption: NAME },
  knowsLanguage: ['en', 'ru', 'fr', 'uk'],
  knowsAbout: [...new Set([...toolGroups.flatMap((group) => group.items.map((item) => item.name)), ...services.map((s) => s.title)])],
  sameAs: socials.map((s) => s.href),
};
const website = { '@type': 'WebSite', '@id': WEBSITE, url: `${SITE}/`, name: NAME, inLanguage: ['en', 'fr', 'ru'], publisher: { '@id': PERSON } };

/** The same facts for search engines, in the form they ask for (schema.org). */
export function schemaFor(path: string, title: string, line: string): string {
  const url = path === '/' ? `${SITE}/` : SITE + path;
  const project = projects.find((x) => path === `/works/${x.slug}`);
  const page = { '@id': `${url}#page`, url, name: title, description: line, isPartOf: { '@id': WEBSITE } };
  const graph: object[] = [person, website];
  if (path === '/') graph.push({ '@type': 'ProfilePage', ...page, mainEntity: { '@id': PERSON } });
  else if (path === '/works') graph.push({ '@type': 'CollectionPage', ...page, about: { '@id': PERSON }, hasPart: projects.map((x) => ({ '@id': `${SITE}/works/${x.slug}#project` })) });
  else if (project) {
    graph.push(
      { '@type': 'WebPage', ...page, mainEntity: { '@id': `${url}#project` } },
      {
        '@type': 'CreativeWork',
        '@id': `${url}#project`,
        name: project.title,
        description: project.desc,
        image: SITE + project.image,
        keywords: project.tags.join(', '),
        creator: { '@id': PERSON },
        url: project.live ?? project.github ?? url,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: NAME, item: `${SITE}/` },
          { '@type': 'ListItem', position: 2, name: 'Work', item: `${SITE}/works` },
          { '@type': 'ListItem', position: 3, name: project.title, item: url },
        ],
      },
    );
  } else graph.push({ '@type': 'WebPage', ...page });
  // a "<" inside the data could close the script it stands in
  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>`;
}

/** The pictures of a page, for the site map: this is how a portrait gets into image search under its name. */
export function picturesOf(path: string): string[] {
  const project = projects.find((x) => path === `/works/${x.slug}`);
  if (path === '/') return ['/img/portrait.webp'];
  return project ? [project.image, ...(details[project.slug]?.gallery ?? []).map((shot) => shot.src)] : [];
}

/** llms.txt: the site on one page, for assistants that look for it. */
export function llmsTxt(): string {
  return [
    `# ${NAME}`,
    `> ${hero.title.join(' ')} ${hero.sub}`,
    `Name in Cyrillic: ${NAME_CYRILLIC.join(' / ')}. Portrait: ${SITE}/img/portrait.webp`,
    '## About',
    ...about.blocks.flatMap((block) => block.paragraphs),
    about.stats.map((s) => `- ${s.value}${s.suffix} ${s.label}`).join('\n'),
    '## Projects',
    projects.map((x) => `- [${x.title}](${SITE}/works/${x.slug}) (${x.year}, ${x.status}, ${x.context}): ${x.desc}${x.live ? ` Live: ${x.live}` : ''}`).join('\n'),
    '## What I do',
    services.map((s) => `- ${s.title}: ${s.detail}`).join('\n'),
    '## Tools',
    toolGroups.map((group) => `- ${toolsLine(group)}`).join('\n'),
    '## Contact',
    [`- Email: ${EMAIL}`, ...socials.map((s) => `- ${s.label}: ${s.href}`)].join('\n'),
  ].join('\n\n') + '\n';
}
