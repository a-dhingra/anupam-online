# anupam.org

A working model of a data pipeline that doubles as my portfolio. Scroll to follow records from five messy
sources, through a validation gate, into one golden source and a control room, then on to a workshop of things I've built.

Static site: [three.js](https://threejs.org) (WebGL) and plain JavaScript, bundled by Vite. No framework, no backend.

## Run it

```sh
npm install
npm run dev      # local development
npm run build    # writes ./build, which Azure Static Web Apps publishes
```

## Where things are

| File | What it holds |
|---|---|
| `index.html` | All the words: pipeline copy, experience, contact |
| `src/credentials.js` | Every certificate. `top: true` puts one in the short list; the rest are grouped by area |
| `src/projects.js` | Workshop projects and the AI-3.js apps embedded from GitHub Pages |
| `src/scene/pipeline.js` | The line, the records, the gate and the control room |
| `src/scene/objects.js` | Workshop models, built from parts that fly apart |
| `src/scene/stage.js` | Renderer, lighting and one camera position per section |
| `src/styles.css` | Layout and colours |

To add a project, add an entry to `src/projects.js` and a builder with the same `id` in `src/scene/objects.js`.

The page works without WebGL, starts paused for visitors who prefer reduced motion, and stops drawing when the model is off screen.
All data in the model is made up.
