# Deployments

theanupam.org is an Azure Static Web App (default address blue-moss-0877ff80f.2.azurestaticapps.net).
anupam.org is hosted elsewhere and is not deployed from this repository. The workflow in `.github/workflows/` deploys every push to `main`
to the live site, and builds a separate preview for every pull request into `main`.

## Live before version 3.0.0

| | |
|---|---|
| Commit | `1f791d9` on `main`, 2026-02-22, "Update experience section with sharper, metric-driven content" |
| What it is | The original React and TypeScript portfolio (`package.json` name "Personal Portfolio Web Page", version 0.1.0) |
| Status | Live on theanupam.org until version 3.0.0 is merged into `main` |

## Version 3.0.0: "What's tangled?" (branch `untangled-blue`)

A static site built with three.js and Vite, no framework. The visitor picks one of six problems and the 3D
yarn untangles into a chart of how Anupam solved it.

- Four-blue palette: ice #90d5ff, azure #57b9ff, steel #77b1d4 and slate #517891, with tints and shades.
  Every background picks light or dark text by contrast (`src/tone.js`).
- Photo and speech bubble on every answer; centred opening title.
- Six problems: roadmap (data lineage of 15,000+ data points), bad data, report value traceability,
  regulatory controls, five systems into one golden source, and 120 applications on one protocol.
- Career led by "Business Systems Analyst III / Product Manager" at Arch Capital Group.
- 24 certifications, including SnowPro Core (2026) and the Accredited Mortgage Professional (2026),
  earned through School of Mortgage Banking I to III.

Other palettes tried along the way stay in history on the `untangled` branch.

## Version 3.0.1: bigger landing photo (branch `bigger-photo`, PR #2)

Released 2026-12-22, from feedback that the photo was too small.

- Landing photo is 10.4rem across (166px), and 8.4rem (134px) on screens up to 800px tall:
  about six times the area it had in 3.0.0.
- On phones the photo sits above the name, centred.
- Below 660px tall, the problem rows have slightly less padding so the list still fits on the first screen.

Version 3.0.0 is merge commit `609f401`. To go back to it, revert the 3.0.1 merge commit.

## Version 3.1.0: Code Art Studio at /studio/ (branch `feature/code-art-studio`)

- Code Art Studio now lives on this site at theanupam.org/studio/ (`public/studio/index.html`). It was a separate
  Azure Static Web App at green-sand-067e6130f.2.azurestaticapps.net.
- The redesign is built with three.js and WebGL shaders. Patterns are drawn in 2D on an offscreen canvas and wrapped
  around a 3D shape the visitor can paint on, then saved as a wallpaper (screen, 4K, phone, square) or a tileable
  texture. It has a moving shader backdrop, bloom, drifting particles, and ripples where the brush touches.
- The page is self-contained, with no build step: Vite copies it as is, and it loads three.js 0.170.0 from jsDelivr.
  It has a "← theanupam.org" link back to the home page.
- The Code Art Studio entry in `src/projects.js` now points to `/studio/`, with new wording.
- green-sand is unchanged and still serves the old p5.js page.

To go back to 3.0.1, revert the 3.1.0 merge commit.

## Version 3.2.0: Where I've worked (branch `feature/where-ive-worked`)

- New section above the personal projects: a list of seven cities beside a low-poly globe with a marker for each.
  Choosing a city flies the globe to it. The cities are in `src/places.js`.
- The globe (`src/globe.js`) uses the three.js already on the site and loads when the section scrolls into view.
  Its map of land (`src/land.js`) is made from Natural Earth, which is in the public domain.
- Without WebGL only the list shows, and visitors who prefer reduced motion get no flying.

To go back to 3.1.0, revert the 3.2.0 merge commit.

## Version 3.2.1: Raftor and Lost-at-Sea (branch `feature/raftor-lost-at-sea`)

- In the personal projects list, Raftor and Lost-at-Sea replace Zib the Alien and Three.js Odyssey. Both older apps
  are still in the AI-3.js gallery.
- The intro no longer says every model and sound is generated in code, because the two new games also use image,
  model or audio files.

To go back to 3.2.0, revert the 3.2.1 merge commit.

## Rolling back

To take down the latest version, revert the merge on `main` and push:

```sh
git revert -m 1 <merge commit>   # or, for a fast-forward merge: git revert <first>^..<last>
git push origin main
```

Azure redeploys the previous site from that push. Keep this file updated whenever `main` changes.
