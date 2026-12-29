# Portfolio

The portfolio of Anton Shyshenko, frontend engineer in Nice, France.

**[antonshyshenko.com](https://antonshyshenko.com)** · the first version is still at [banderos14.github.io](https://banderos14.github.io)

- The projects run live inside the page, on a desktop, a tablet and a phone.
- The Wish page is a 3D scene where fruit is pressed into a drink.
- Three languages: English, French and Russian.

## Built with

React 18, TypeScript, Vite, SCSS Modules, Three.js with React Three Fiber, cannon-es, Motion.

## Run it

```bash
npm install
npm run dev
```

`npm run build` checks the types and writes the site to `dist/`.

## Where things are

| Folder | What is in it |
| --- | --- |
| `src/pages`, `src/components` | the pages and their blocks |
| `src/wish` | the 3D scene |
| `src/data` | projects, contacts and texts in English |
| `src/i18n` | French and Russian |
| `public/demo` | harmless copies of projects that cannot be shown live |

## Branches

Work happens in `develop`. What is merged into `main` is published to antonshyshenko.com by GitHub Actions.

## Licence

All rights reserved, see [LICENSE](LICENSE). Authors of the 3D models: [credits](public/credits.txt).
