const PAGES = 'https://a-dhingra.github.io/AI-3.js/';

// Six of the AI-3.js apps. The gallery has them all.
export const apps = [
  { id: 'racer',  name: 'Apex Rush',       path: 'car-racing/',             made: 'three.js, generated sound, AI rivals', blurb: 'An arcade racer with five vehicles, two circuits and up to seven AI rivals. Drift to fill the nitro tank, then burn it on the straight.' },
  { id: 'plane',  name: 'Skyward',         path: 'Plane%20Simulator/',      made: 'three.js, flight model, live 3D cockpits', blurb: 'A flight simulator with five aircraft and an island with two working airports. The wings stall, buffet and leave vapour trails.' },
  { id: 'ant',    name: 'Six Legs',        path: 'six-legs/',               made: 'three.js, procedural walking', blurb: 'The world is huge and you are an ant. Climb anything across three giant worlds.' },
  { id: 'raft',   name: 'Raftor',          path: 'raftor/',                 made: 'three.js, raft physics, three rivers', blurb: 'Solo whitewater rafting on the Ganga, the Colorado and the Congo. Read the water, hit waves bow first and stay upright.' },
  { id: 'can',    name: 'This is Farta',   path: 'this-is-farta/',          made: 'three.js, first-person, very silly', blurb: 'The world ended. Lunch did not. Scavenge dodgy food in a ruined city and let the zombies have it.' },
  { id: 'boat',   name: 'Lost-at-Sea',     path: 'lost-at-sea/',            made: 'three.js, living ocean, three boats', blurb: 'One small boat, no signal, and a sea that keeps getting worse. Grab supplies, dodge wreckage and ride out the storms.' },
].map((a) => ({ ...a, url: PAGES + a.path }));

export const gallery = { id: 'all', name: 'All six', url: PAGES };

export const projects = [
  ...apps,
  { id: 'canvas', name: 'Code Art Studio', made: 'three.js, WebGL shaders, Canvas', blurb: 'Generative patterns wrapped around a 3D shape you can paint on. Turn it, pick your frame and save it as a wallpaper.', link: '/studio/' },
  { id: 'camera', name: 'Photography',     made: 'HTML, CSS, JavaScript, a Canon and patience', blurb: 'A portfolio site for the other thing I make: photographs.', link: 'https://lemon-wave-03d25f10f.2.azurestaticapps.net/' },
];
