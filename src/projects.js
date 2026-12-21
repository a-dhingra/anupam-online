const PAGES = 'https://a-dhingra.github.io/AI-3.js/';

// The six AI-3.js apps. `id` matches a builder in scene/objects.js.
export const apps = [
  { id: 'racer',  name: 'Apex Rush',       path: 'car-racing/',             made: 'three.js, generated sound, AI rivals', blurb: 'An arcade racer with five vehicles, two circuits and up to seven AI rivals. Drift to fill the nitro tank, then burn it on the straight.' },
  { id: 'plane',  name: 'Skyward',         path: 'Plane%20Simulator/',      made: 'three.js, flight model, live 3D cockpits', blurb: 'A flight simulator with five aircraft and an island with two working airports. The wings stall, buffet and leave vapour trails.' },
  { id: 'ant',    name: 'Six Legs',        path: 'six-legs/',               made: 'three.js, procedural walking', blurb: 'The world is huge and you are an ant. Climb anything across three giant worlds.' },
  { id: 'alien',  name: 'Zib the Alien',   path: 'alien/',                  made: 'three.js, procedural animation, physics shards', blurb: 'A three-eyed alien on a small planet, animated entirely by code. It blasts crystals with eye beams.' },
  { id: 'can',    name: 'This is Farta',   path: 'this-is-farta/',          made: 'three.js, first-person, very silly', blurb: 'The world ended. Lunch did not. Scavenge dodgy food in a ruined city and let the zombies have it.' },
  { id: 'knot',   name: 'Three.js Odyssey', path: 'Three.js%20Odyssey/',    made: 'Interactive course, live code editor', blurb: 'The course I built to teach 3D on the web. Change the code beside a scene, press Run and watch it update.' },
].map((a) => ({ ...a, url: PAGES + a.path }));

export const gallery = { id: 'all', name: 'All six', url: PAGES };

export const projects = [
  ...apps,
  { id: 'canvas', name: 'Code Art Studio', made: 'p5.js, Canvas, Azure Static Web Apps', blurb: 'Generative art you can steer. Pick a mode, move the controls and the drawing changes as you watch.', link: 'https://green-sand-067e6130f.2.azurestaticapps.net/' },
  { id: 'camera', name: 'Photography',     made: 'HTML, CSS, JavaScript, a Canon and patience', blurb: 'A portfolio site for the other thing I make: photographs.', link: 'https://lemon-wave-03d25f10f.2.azurestaticapps.net/' },
];
