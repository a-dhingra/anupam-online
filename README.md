# theanupam.org: What's tangled?

**Version 3.2.0.** What is live, what it replaced and how to roll back: see [DEPLOYMENTS.md](DEPLOYMENTS.md).

A portfolio that starts with the visitor's problem. They pick one of six, and 120 strands of 3D yarn untangle
into a chart of how I solved it. At the end they type their own, and the knot winds into a ball.

Static site: [three.js](https://threejs.org) (WebGL) and plain JavaScript, bundled by Vite. No framework, no backend.

```sh
npm install
npm run dev      # local development
npm run build    # writes ./build, which Azure Static Web Apps publishes
```

| File | What it holds |
|---|---|
| `index.html` | The words, including career and contact |
| `src/problems.js` | The six problems, their answers and background colours |
| `src/tone.js` | Picks light or dark text for any background, by contrast |
| `src/styles.css` | The four-blue palette (top of file) and layout |
| `src/threads.js` | The yarn. Each shape is a function that returns a point for a strand and a position along it |
| `src/places.js` | The cities I've worked in, listed and pinned on the globe |
| `src/globe.js`, `src/land.js` | The low-poly globe, and its map of land from Natural Earth (public domain) |
| `src/credentials.js` | Every certificate, grouped by area |
| `src/projects.js` | The AI-3.js apps, opened from GitHub Pages, and the other projects |
| `public/studio/index.html` | Code Art Studio, a standalone page served at `/studio/`. Vite copies it into the build unchanged; three.js comes from a CDN |

The shapes are true to scale: 120 strands for 120 applications, 85 for 85 controls, 100 records with 15 bad ones,
and one value traced back through its logic to three sources. Keep them that way when adding one.

Works without WebGL, jumps straight to the result for visitors who prefer reduced motion, and stops drawing when off screen.
