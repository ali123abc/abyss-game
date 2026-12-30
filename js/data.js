// All tunable game content lives here: growth stages, species and body parts.
import { cleanStyle } from './style.js';
export const STAGE_R = [1, 1.6, 2.6, 4.2, 6.6];
// what one bite of each food is worth: growth towards the next stage, and DNA
// The boost: a short burst to escape or strike with, not a way to travel. cost = energy, power = times your normal speed, time = seconds it lasts,
// ram = how hard it hits, worn = how many times harder against a worn-out guardian, tired = seconds before energy starts to come back, back = energy regained a second (starving is what is left of that with no food), saves and jet = what each Jet does to cost and power
export const DASH = { cost: 42, power: 1.75, time: .26, ram: 2.4, worn: 6.5, tired: 2, back: 9, starving: .4, saves: .85, jet: .22 };
// heal: how much of your health each bite gives back, before the challenge level is applied. Algae heals more, because algae eaters cannot fight as well
export const FOOD = { plant: { growth: 1.05, dna: 1.4, heal: .08 }, meat: { growth: 1.15, dna: 2, heal: .025 } };
// Feeding beds, where most of the algae grows. apart = how far from one bed to the next, chance = how likely each region is to have one, size = radius in body lengths, plants and buds = how many leafy plants and bunches of algae on each,
// regrow = seconds for one plant to grow a bunch back, quiet = seconds of peace after its hunters are beaten, leash = how far they chase, in bed sizes, loose = how much algae drifts in open water, fixed = beds with a set place (x, y, size), bare = places kept clear (x, y, distance)
export const BED = {
  apart: 32, chance: { open: .5, shallows: .85, forest: .9, vents: .3, deep: .3 }, size: [4.5, 8], plants: [4, 9], buds: 5, regrow: 11, quiet: 120, leash: 2.6, loose: 9,
  fixed: [[24, -8, 5], [-19, 21, 5.5], [-4, -30, 4.5], [70, 34, 8], [25, 66, 6.5], [-68, 38, 4.5]], bare: [[-54, -6, 24], [-14, -52, 20], [52, 20, 16], [8, 52, 16], [-46, 44, 14]],
};
export const STAGE_NEED = [40, 80, 92, 85, 92];
export const STAGE_NAME = ['Speck', 'Swimmer', 'Forager', 'Contender', 'Giant of the drop'];

// Water colours for each stage: [light, middle, deep]
export const WATER = [
  ['#7fe3c4', '#17998f', '#07424f'],
  ['#84dcec', '#1288ad', '#06355c'],
  ['#8cc4f2', '#2467b3', '#0b2458'],
  ['#b9a6ee', '#4c4aa8', '#161747'],
  ['#ffd9a0', '#2f93a6', '#0a3357'],
];

// shape: len = stretch, taper > 0 = wide at the front, lump/freq = bumps on the outline
export const SPECIES = {
  mote: { name: 'Mote', note: 'Harmless drifter. Eats algae.', r: .55, diet: 'plant', speed: 2.6, tough: .7, power: 0, school: 1, w: 2.4,
    look: { len: 1.02, taper: 0, a: '#ffe08a', b: '#ff9f5a', pat: 1, eyes: 1, eye: .4, cilia: 14, mouth: 'filter' } },
  dartling: { name: 'Dartling', note: 'Quick and nervous. Swims in groups.', r: .72, diet: 'plant', speed: 4.3, tough: .7, power: 0, school: 1, w: 2,
    look: { len: 1.45, taper: .22, a: '#8ff0ff', b: '#3d7bff', pat: 2, eyes: 2, eye: .25, tails: 1, mouth: 'filter' } },
  nipper: { name: 'Nipper', note: 'Small hunter. Goes for anything its own size.', r: .95, diet: 'meat', speed: 3.7, tough: .8, power: .8, w: 1.5,
    look: { len: 1.2, taper: .25, a: '#ff8fb0', b: '#c4265e', pat: 2, eyes: 2, eye: .24, tails: 1, mouth: 'jaw' } },
  pufflet: { name: 'Pufflet', note: 'Slow, round and full of meat.', r: 1.35, diet: 'plant', speed: 2.1, tough: 1, power: 0, w: 1.8,
    look: { len: 1, taper: 0, lump: .06, freq: 7, a: '#f7c3ff', b: '#a05be0', pat: 1, eyes: 2, eye: .3, cilia: 26, mouth: 'filter' } },
  thornback: { name: 'Thornback', note: 'Peaceful, but painful to touch.', r: 1.9, diet: 'plant', speed: 2.2, tough: 1.6, power: 0, spikes: 1, w: 1.1,
    look: { len: 1.1, taper: -.1, a: '#d8e36a', b: '#5f8f2a', pat: 3, eyes: 2, eye: .2, spikes: 9, cilia: 16, mouth: 'filter' } },
  razorfin: { name: 'Razorfin', note: 'Fast predator. Keep your distance.', r: 2.2, diet: 'meat', speed: 4.1, tough: 1, power: 1, w: 1.1,
    look: { len: 1.6, taper: .3, a: '#ff9b6b', b: '#a81e3c', pat: 2, eyes: 2, eye: .18, tails: 2, fins: 2, mouth: 'jaw' } },
  veil: { name: 'Veil', note: 'Drifts along on stinging tendrils.', r: 3, diet: 'plant', speed: 1.4, tough: 1.1, power: 0, spikes: .8, w: .9,
    look: { len: .95, taper: .1, lump: .05, freq: 9, a: '#d9f6ff', b: '#6fb6ff', pat: 1, eyes: 1, eye: .3, tails: 7, mouth: 'filter' } },
  gulper: { name: 'Gulper', note: 'Enormous mouth and endless appetite.', r: 3.7, diet: 'meat', speed: 3.3, tough: 1.1, power: 1.1, w: 1.2,
    look: { len: 1.15, taper: .38, a: '#a8f0b0', b: '#1f7a6a', pat: 3, eyes: 2, eye: .17, tails: 1, plates: [.95], mouth: 'jaw', jaw: 1.6 } },
  mantle: { name: 'Mantle', note: 'Gentle grazer that travels in herds.', r: 4.6, diet: 'plant', speed: 2.8, tough: 1.1, power: 0, school: 1, w: 1.7,
    look: { len: 1.05, taper: .1, a: '#ffd1a1', b: '#e0637a', pat: 1, eyes: 2, eye: .17, fins: 4, cilia: 20, plates: [.75], mouth: 'filter' } },
  ironbloom: { name: 'Ironbloom', note: 'A living fortress. Very hard to hurt.', r: 6.4, diet: 'plant', speed: 1.8, tough: 2, power: 0, spikes: 1.1, w: 1.1,
    look: { len: 1, taper: 0, lump: .07, freq: 8, a: '#b9c6ff', b: '#4a4f9c', pat: 3, eyes: 3, eye: .15, spikes: 13, mouth: 'filter' } },
  dreadmaw: { name: 'Dreadmaw', note: 'Hunts Mantle herds, and you.', r: 7.6, diet: 'meat', speed: 3.7, tough: 1.1, power: 1.1, w: 1.2,
    look: { len: 1.4, taper: .32, a: '#d49bff', b: '#4b1c8c', pat: 2, eyes: 4, eye: .13, tails: 2, spikes: 5, plates: [.62], mouth: 'jaw', jaw: 1.3 } },
  leviathan: { name: 'Leviathan', note: 'The ruler of the drop, for now.', r: 11.5, diet: 'meat', speed: 3.4, tough: 1.3, power: 1.1, w: .7,
    look: { len: 1.75, taper: .2, a: '#6fd6d2', b: '#0d3b66', pat: 3, eyes: 4, eye: .1, tails: 3, fins: 6, plates: [.75, 1.45], mouth: 'jaw', jaw: 1.2 } },
  // --- species with special behaviour or a home zone ---
  leech: { name: 'Leech', note: 'Latches on and drains you. Dash to shake it off.', r: .5, diet: 'meat', speed: 4.6, tough: .6, power: 0, behave: 'leech', w: .8, scale: [.12, .75], home: { forest: 2, open: .5, deep: .8 },
    look: { len: 1.5, taper: -.2, a: '#c96a8a', b: '#5a1f3d', pat: 2, eyes: 1, eye: .3, tails: 1, mouth: 'jaw', jaw: .8 } },
  tender: { name: 'Tender', note: 'A friend. It nibbles wounds clean and heals you.', r: .6, diet: 'plant', speed: 4.4, tough: .8, power: 0, behave: 'tend', w: .7, scale: [.12, .8], home: { shallows: 1.8, open: .8, forest: .8, vents: .5 },
    look: { len: 1.25, taper: .1, a: '#ffffff', b: '#ff7fb6', pat: 2, eyes: 2, eye: .3, fins: 2, tails: 1, mouth: 'filter' } },
  glimmer: { name: 'Glimmer', note: 'Lights up the deep in drifting shoals.', r: .85, diet: 'plant', speed: 3.4, tough: .7, power: 0, school: 1, w: 2.4, scale: [.13, 1.3], home: { deep: 3 }, glow: '#7dffe0',
    look: { len: 1.2, taper: .1, a: '#a8ffef', b: '#1aa7a0', pat: 1, eyes: 2, eye: .28, tails: 1, mouth: 'filter' } },
  needler: { name: 'Needler', note: 'Hunts in packs and attacks cells twice its size.', r: 1.15, diet: 'meat', speed: 4.5, tough: .6, power: .75, school: 1, brave: 2.2, w: .9, home: { open: .9, shallows: .8, vents: .7 },
    look: { len: 1.75, taper: -.12, a: '#fff06a', b: '#d1492c', pat: 2, eyes: 2, eye: .2, tails: 1, fins: 2, mouth: 'jaw', jaw: .9 } },
  cinder: { name: 'Cinder', note: 'Lives in poison and bursts into more of it.', r: 1.7, diet: 'plant', speed: 2.4, tough: 1.1, power: 0, immune: 1, puff: 1, w: 2.2, scale: [.24, 2.4], home: { vents: 3 }, glow: '#ff8a3c',
    look: { len: 1, taper: 0, lump: .08, freq: 6, a: '#ffb36b', b: '#7a2a1d', pat: 3, eyes: 2, eye: .22, cilia: 18, mouth: 'filter' } },
  lurker: { name: 'Lurker', note: 'Lies hidden among the weeds, waiting.', r: 2.5, diet: 'meat', speed: 4.4, tough: 1, power: 1.1, behave: 'ambush', w: 1.3, home: { forest: 3.4 },
    look: { len: 1.35, taper: .35, lump: .05, freq: 7, a: '#8fc26a', b: '#2d5a37', pat: 3, eyes: 2, eye: .2, tails: 1, fins: 4, mouth: 'jaw', jaw: 1.4 } },
  sparkeel: { name: 'Sparkeel', note: 'Stuns its prey with a shock. Watch for the flicker.', r: 3, diet: 'meat', speed: 3.7, tough: 1, power: .9, shock: 1, w: 1.1, home: { vents: 1.8, deep: 1.4, open: .35 }, glow: '#ffe95c',
    look: { len: 2, taper: .1, a: '#7fa4ff', b: '#1d2f8f', pat: 2, eyes: 2, eye: .17, tails: 1, fins: 6, mouth: 'jaw' } },
  lantern: { name: 'Lantern', note: 'That is not food. It is bait.', r: 5.2, diet: 'meat', speed: 3.9, tough: 1.1, power: 1.1, behave: 'ambush', w: 1.3, home: { deep: 3.2 }, glow: '#9dff5c', lure: 1,
    look: { len: 1.1, taper: .4, a: '#6d6fae', b: '#1c1840', pat: 1, eyes: 2, eye: .15, tails: 1, fins: 2, lure: 1, mouth: 'jaw', jaw: 1.6 } },
  ramhorn: { name: 'Ramhorn', note: 'Charges in a straight line. Step aside, then strike from behind.', r: 2.3, diet: 'meat', speed: 3.4, tough: 1.2, power: .9, charge: 1, w: 1.2, home: { open: 1, vents: 1.2, shallows: .7 }, scale: [.6, 2.1],
    look: { len: 1.3, taper: .3, a: '#ffcf7a', b: '#8a4a1c', pat: 2, eyes: 2, eye: .17, tails: 1, plates: [.62], horns: 1, mouth: 'jaw', jaw: .9 } },
  splitter: { name: 'Splitter', note: 'Beat one and you have two smaller ones.', r: 2, diet: 'plant', speed: 2.3, tough: .9, power: 0, split: 2, w: 1.3, scale: [.4, 2.4], home: { open: 1, forest: 1.5, deep: 1 },
    look: { len: 1.15, taper: 0, lump: .07, freq: 4, a: '#ffb3f3', b: '#7d3fd0', pat: 1, eyes: 2, eye: .24, cilia: 20, mouth: 'filter' } },
  snatcher: { name: 'Snatcher', note: 'Steals your DNA and runs. Catch it to take back double.', r: .8, diet: 'meat', speed: 5.1, tough: .7, power: 0, behave: 'thief', w: .8, scale: [.12, .9], home: { open: 1, shallows: 1, forest: .8, vents: .8 },
    look: { len: 1.5, taper: .25, a: '#c9ff8a', b: '#2b3a67', pat: 2, eyes: 2, eye: .3, tails: 2, fins: 2, mouth: 'jaw', jaw: .7 } },
  colossus: { name: 'Colossus', note: 'A wandering giant that only wants algae.', r: 15, diet: 'plant', speed: 1.7, tough: 2, power: 0, w: .5, scale: [.5, 3.6], home: { open: 1, shallows: 1.4, forest: .6 },
    look: { len: 1.25, taper: .05, lump: .03, freq: 9, a: '#bfeadb', b: '#3f8f9c', pat: 3, eyes: 4, eye: .1, tails: 3, fins: 6, cilia: 34, plates: [.7, 1.4], mouth: 'filter' } },
  // so large that it takes a whole pack (see goliath.js, which decides its real size and where it lives). A scale of nothing keeps it from turning up like other cells
  goliath: { name: 'Goliath', note: 'Too big for anyone alone. A pack of five can bring it down.', r: 34, diet: 'plant', speed: 1.4, tough: 3, power: 0, immune: 1, behave: 'goliath', w: .1, scale: [0, 0],
    look: { len: 1.4, taper: .12, lump: .035, freq: 11, a: '#e8a878', b: '#4a1f3f', pat: 3, ps: 1.5, eyes: 4, eye: .085, tails: 5, fins: 6, cilia: 40, warts: 26, crest: 8, op: 1, ss: 2, mouth: 'filter' } },
};

/* ---------- places ----------
   Zones are laid out like a compass around the start: up is the shallows, down is the deep. */
export const HOME = { size: [9, 12.5, 16.5, 21, 26], mates: [2, 3, 5, 7, 9], cost: [40, 110, 220, 360] }; // territory radius in body lengths, mates it can support, DNA to reach the next level
// A new game starts with no home: home.level is 0 until you claim one of the four places in SITES.
// at = where you hatch, meals and lost = how many meals, and seconds without finding a place, before a faint light shows the way to one, strength = how much of the first growth bar you need before you can settle, compare = how many places you must have seen first, unless you are still searching after `late` seconds,
// hold = seconds beside the reef for your coral to take root, slip = seconds for that to fade if you leave, around = how far a place changes the water round it, dna = reward for finding one, mates = how many cells then join you, cells = how many wild cells live around you before that (16 is usual)
export const START = { at: [0, 0], meals: 6, lost: 75, compare: 2, late: 600, strength: .8, hold: 24, slip: 45, around: 24, dna: 5, mates: 2, cells: 12 };
// The four places that could be your first home, in body lengths on the big map. good and bad are shown when you find one.
// While you live there: food = mates it feeds more or fewer than usual, visit and raid = how often hostile visitors and raids come (1 is usual), grow = how fast your young grow up
// Around it: water = changes to the open water (see ZONES), roam = how often giant hunters pass before you have a home, rival and rivals = what else wants the place. old = the greys of the empty reef
export const SITES = {
  hollow: { name: 'Green Hollow', at: [52, 20], good: 'Thick with algae. Feeds two more of your family.', bad: 'The food draws hunters, so more come to visit.', food: 2, visit: 1.7, roam: 1.5, rival: ['nipper'], rivals: 2,
    line: '#b8f27a', pal: ['#c8f2a0', '#2c9a6a', '#0c4238'], water: { greens: 1.7, hunters: 1.4, plants: 8, note: 'Thick with algae.' }, old: ['#66786a', '#a9bda6'] },
  cradle: { name: 'Stone Cradle', at: [-54, -6], good: 'Rock walls keep most hunters and raiders away.', bad: 'Little grows here. Feeds one less of your family.', food: -1, visit: .35, raid: .6, roam: .6, rival: ['nipper'], rivals: 1,
    line: '#c8c8b0', pal: ['#c4d2d0', '#4f8088', '#1a343e'], water: { greens: .5, hunters: .6, plants: 3, note: 'Bare rock on every side.' }, old: ['#77777a', '#b8b8b4'] },
  ledge: { name: 'Sunlit Ledge', at: [8, 52], good: 'Bright and warm. Feeds one more, and your young grow up faster.', bad: 'Open on all sides, so raiders find it more often.', food: 1, raid: 1.6, grow: 1.6, rival: ['ramhorn'], rivals: 1,
    line: '#ffe6a0', pal: ['#fff0b0', '#48c4bc', '#118090'], water: { greens: 1.4, plants: 2, note: 'Bright, warm and open.' }, old: ['#8a8474', '#c8c0a8'] },
  trench: { name: 'Quiet Trench', at: [-14, -52], good: 'Everything you eat near here gives half as much DNA again.', bad: 'Dark, with little algae and larger hunters.', visit: 1.2, roam: 1.3, rival: ['razorfin'], rivals: 1,
    line: '#8fa0e0', pal: ['#5a86c4', '#1a3a74', '#071230'], water: { greens: .7, meat: 1.6, hunters: 1.3, dna: 1.5, dark: .6, note: 'Dark and still.' }, old: ['#525e74', '#8c9ab4'] },
};
// Rock shelters to hide in. at = ones in a chosen place (the first is near where you hatch, and four stand round Stone Cradle), and the rest are scattered no closer than apart, up to reach from the middle
export const SHELTERS = { seed: 41, count: 26, apart: 17, reach: 74, at: [[11, -7], [-9, 13], [-38, -8], [-54, 11], [-70, -6], [-52, -23]] };
// The giant hunters that roam before you have a home. first = seconds before the first one, gap = seconds between them, size = body lengths, passes = how many times it swims by, miss = how far to your side it aims,
// sight = how far it sees you, wary = how quickly it makes up its mind, speed = compared with yours, chase = seconds before it gives up, bite = how hard, compared with other hunters
export const ROAM = { kinds: ['gulper', 'dreadmaw', 'razorfin'], first: 38, gap: [30, 50], size: [3, 4.6], passes: 2, miss: [4, 9], sight: 12, wary: .75, speed: 1.08, chase: 6, bite: 1.7 };
const P = (...a) => a.map(([t, x]) => ({ t, a: x }));
// rival colonies: each gains parts from its design as its reef levels up. mood below -20 attacks on sight, 60 or more is an ally
export const RIVALS = {
  sunspear: { name: 'Sunspear', note: 'Gentle grazers. They would rather trade than fight.', at: [6, 112], mood: 10, line: '#fff0a0', coral: [['#ffd84d', '#fff6c4'], ['#ffb03b', '#ffe9b0'], ['#fff1a8', '#ffffff']],
    cell: { len: 1.35, taper: .05, lump: 0, freq: 6, a: '#fff2a0', b: '#f09a1f', pat: 2, parts: P(['proboscis', 0], ['flagellum', Math.PI], ['eye', .75], ['spike', 1.3], ['cilia', 2], ['spike', 2.4], ['spike', .5], ['flagellum', 2.7], ['stalk', 1], ['plate', 1.7]) } },
  thornweed: { name: 'Thornweed', note: 'They leave you alone if you leave them alone.', at: [-114, 8], mood: -5, line: '#b8f27a', coral: [['#5fae4a', '#d6ff9a'], ['#2f7d58', '#a8f0c0'], ['#8a6b3a', '#e6cf8a']],
    cell: { len: 1.05, taper: .1, lump: .05, freq: 7, a: '#b5e86a', b: '#2c6b3c', pat: 3, parts: P(['jaw', 0], ['flagellum', Math.PI], ['eye', .8], ['spike', 1.5], ['spike', 2.1], ['plate', 1.1], ['spike', 2.6], ['toxin', 2.35], ['plate', 1.8], ['cilia', 1.3]) } },
  emberjaw: { name: 'Emberjaw', note: 'Raiders. They will come for your reef.', at: [114, -6], mood: -60, immune: 1, line: '#ff6a4a', coral: [['#c93a2a', '#ffb07a'], ['#7a1f2e', '#ff7a5a'], ['#ff7a2a', '#ffe08a']],
    cell: { len: 1.25, taper: .3, lump: 0, freq: 6, a: '#ff9a5a', b: '#8a1420', pat: 2, parts: P(['jaw', 0], ['flagellum', 2.8], ['eye', .75], ['spike', 1.6], ['horn', .4], ['jet', Math.PI], ['spike', 2.2], ['plate', 1.2], ['flagellum', 2.4], ['spike', 1.2]) } },
  nightglass: { name: 'Nightglass', note: 'Silent, armoured, and at home in the dark.', at: [-8, -116], mood: -30, line: '#8ab0ff', glow: '#7a9cff', coral: [['#3a4fc9', '#a8c4ff'], ['#6a3ac9', '#dcb8ff'], ['#1f8aa8', '#a0f4ff']],
    cell: { len: 1.5, taper: .12, lump: 0, freq: 6, a: '#8fa8ff', b: '#251a66', pat: 3, parts: P(['jaw', 0], ['flagellum', Math.PI], ['stalk', .8], ['plate', 1.4], ['spike', 2], ['plate', 2.2], ['zap', 1.1], ['flagellum', 2.7], ['spike', 1.7], ['cilia', 2.5]) } },
};
// Feeding grounds: places outside your home that somebody holds until you beat them. guard = the creature that holds it, or owner = the colony whose champion does.
// algae and prey = how many mates of each kind of eater it feeds. What each benefit does is in grounds.js and game.js, wherever `held` is asked.
// level = reef size, dna and perStage = reward for winning, heal = seconds for a guardian to heal fully, root = seconds to claim free ground, hear = the reef level at which you hear about the grounds,
// size and tough = a guardian compared with your growth stage and its own kind, home = mates your home can feed, keepers = the most mates that can stay on one ground, finish = how many you need to reach the shore
export const GROUND = { level: 2, dna: 40, perStage: 15, heal: 40, root: 8, hear: 3, size: 1.45, tough: 1.35, home: 5, keepers: 3, finish: 3 };
export const GROUNDS = {
  shelf: { name: 'Tide Shelf', at: [72, 118], zone: 'shallows', algae: 3, prey: 2, open: true, guard: 'ramhorn', title: 'Old Ramhorn', tip: 'It charges in a straight line. Step aside, then strike while it is worn out.', gain: 'Your young grow up twice as fast.', risk: 'Open on all sides, so it is attacked more often.', line: '#ffe6a0', coral: [['#e8c47a', '#fff4d0'], ['#d99a6a', '#ffe0c0'], ['#8fcfc0', '#e0fff4']] },
  meadow: { name: 'Sun Meadow', at: [-64, 118], zone: 'shallows', algae: 4, prey: 1, owner: 'sunspear', gain: 'The most algae in the sea.', risk: 'Suffers most when the light fades.', line: '#fff0a0', coral: [['#ffd84d', '#fff6c4'], ['#a6d94d', '#eaffb0'], ['#ffb03b', '#ffe9b0']] },
  tangle: { name: 'Weed Tangle', at: [-118, 66], zone: 'forest', algae: 3, prey: 2, guard: 'lurker', title: 'Giant Lurker', tip: 'It hides and lunges. Strike while it is worn out.', gain: 'Hunters lose sight of you sooner.', risk: 'Lurkers hide nearby.', line: '#a8d878', coral: [['#4f8f4a', '#c8f09a'], ['#2f6d58', '#98d8b8'], ['#7a6b3a', '#d8c88a']] },
  stone: { name: 'Stone Garden', at: [-118, -66], zone: 'forest', algae: 2, prey: 1, owner: 'thornweed', gain: 'Rocky shelter, with room for two more mates.', risk: 'Little food.', line: '#c8c8b0', coral: [['#8a8a7a', '#e0e0cc'], ['#6a7a6a', '#c0d8c0'], ['#9a8a6a', '#e8dcc0']] },
  ember: { name: 'Ember Shelf', at: [118, 64], zone: 'vents', algae: 1, prey: 4, owner: 'emberjaw', gain: 'The most prey in the sea.', risk: 'Patches of poison nearby.', line: '#ff9a6a', coral: [['#c95a2a', '#ffc08a'], ['#8a2f2e', '#ff9a7a'], ['#e88a3a', '#ffe0a0']] },
  chimneys: { name: 'Warm Chimneys', at: [118, -66], zone: 'vents', algae: 2, prey: 3, owner: 'emberjaw', gain: 'Stays warm when the sea turns cold.', risk: 'Suffers most when the vents erupt.', line: '#ffb08a', coral: [['#7a4a5a', '#e8b0b8'], ['#a85a3a', '#ffcaa0'], ['#5a3a4a', '#c890a8']] },
  glimmer: { name: 'Glimmer Field', at: [-68, -118], zone: 'deep', algae: 2, prey: 2, owner: 'nightglass', gain: 'Glowing shoals light up the dark for you.', risk: 'Lanterns and Sparkeels hunt nearby.', line: '#7dffe0', coral: [['#1aa7a0', '#a8ffef'], ['#3a6fc9', '#a8d8ff'], ['#6a4ac9', '#d0c0ff']] },
  fall: { name: 'The Long Fall', at: [66, -118], zone: 'deep', algae: 0, prey: 3, guard: 'lantern', title: 'Great Lantern', tip: 'Its light looks like food. Strike while it is worn out.', gain: 'Sinking remains bring you extra DNA.', risk: 'No algae at all.', line: '#8fa0e0', coral: [['#4a5aa8', '#b0c0ff'], ['#5a4a90', '#d0b8f0'], ['#2f7a90', '#98e0f0']] },
};
const newGround = D => ({ state: D.owner ? 'rival' : 'wild', owner: D.owner || null, hp: 1, hold: 100, met: false, claim: 0, keepers: [] });
export const newGrounds = () => Object.fromEntries(Object.keys(GROUNDS).map(k => [k, newGround(GROUNDS[k])]));
// what a save remembers, with anything missing filled in
export function loadGrounds(saved, rivals) {
  const all = newGrounds(); for (const k in all) { const q = saved?.[k]; if (q && ['wild', 'rival', 'free', 'yours'].includes(q.state)) Object.assign(all[k], q); const g = all[k]; if (!Array.isArray(g.keepers)) g.keepers = []; if (g.keeper) g.keepers.push(g.keeper); delete g.keeper; if (g.state === 'rival' && (!rivals[g.owner] || rivals[g.owner].state === 'taken')) Object.assign(g, { state: 'free', owner: null }); }
  return all;
}
// what a colony can learn after losing to you, by how you hurt it most: the part it grows, and what the game says
export const LESSONS = {
  close: { part: 'spike', text: 'spikes, against bites and jabs' }, ram: { part: 'plate', text: 'shell, against ramming' },
  poison: { part: 'toxin', text: 'to live with poison' }, shock: { part: 'cilia', text: 'to shake off shocks' },
};
/* Branches of your family, one for each rival reef you have taken or made friends with. favours = the parts its region rewards, tint = its second colour
   mates = how many leave home to start one, members = how many live at its reef, dna = seconds for each DNA it sends home, odds = how much it helps when a ground nearby is attacked while you are away */
export const BRANCH = { mates: 2, members: 3, dna: 18, odds: .35 };
export const BRANCHES = {
  sunspear: { name: 'Sunlit branch', favours: ['filter', 'cilia'], tint: '#f0b429', note: 'The shallows favour filter mouths and cilia.' },
  thornweed: { name: 'Weed branch', favours: ['plate', 'spike'], tint: '#3f7d3a', note: 'The weed forest favours shell and spikes.' },
  emberjaw: { name: 'Vent branch', favours: ['jaw', 'toxin'], tint: '#b8322a', note: 'The vent field favours jaws and poison.' },
  nightglass: { name: 'Deep branch', favours: ['eye', 'zap'], tint: '#3a3fae', note: 'The deep favours eyes and shock organs.' },
};
export const HOSTILE = -20, ALLY = 60, giftCost = level => 30 + level * 15;
export const newRivals = () => Object.fromEntries(Object.keys(RIVALS).map(k => [k, { level: k === 'sunspear' ? 1 : 2, guards: k === 'sunspear' ? 3 : 4, hp: 100, mood: RIVALS[k].mood, state: 'rival', met: false }]));
export const standing = s => s.state === 'taken' ? 'yours' : s.mood >= ALLY ? 'allied' : s.mood <= HOSTILE ? 'hostile' : 'wary';
export const ZONES = {
  open: { name: 'Open water', note: 'A bit of everything.', pal: null, greens: 1, meat: 1, plants: 5, hunters: 1, dna: 1, dark: 0, currents: 2 },
  shallows: { name: 'Sunlit shallows', note: 'Warm and calm, with plenty of algae.', pal: ['#fff3b8', '#3cc6b4', '#0d7f8c'], greens: 1.7, meat: .5, plants: 6, hunters: .5, dna: .8, dark: 0, currents: 3 },
  forest: { name: 'Weed forest', note: 'Good grazing, but something is hiding in here.', pal: ['#d3f59a', '#2f8a4e', '#0b3a2c'], greens: 1.4, meat: .8, plants: 14, hunters: .8, dna: 1.2, dark: .12, currents: 0 },
  vents: { name: 'Vent field', note: 'Rich pickings between patches of poison.', pal: ['#ffb27a', '#9a4a5c', '#2c1538'], greens: .7, meat: 2.6, plants: 2, hunters: 1.1, dna: 1.5, dark: .15, currents: 1 },
  deep: { name: 'Dark deep', note: 'Double DNA, if you can see what is coming. Eyes help.', pal: ['#3f6fb8', '#0f2a5e', '#040a24'], greens: .9, meat: 1.2, plants: 2, hunters: 1.3, dna: 2, dark: 1, currents: 1 },
};
const EDGE = 75; // distance from the start to each zone, in body lengths
export function zoneAt(x, y) { const w = Math.sin(x * .05 + 1) * 9 + Math.sin(y * .043) * 9, d = Math.max(Math.abs(x), Math.abs(y)) + w * .6; if (d < EDGE) return 'open'; return Math.abs(y) + w > Math.abs(x) ? (y > 0 ? 'shallows' : 'deep') : x < 0 ? 'forest' : 'vents'; }


/* ---------- the changing seas ----------
   Now and then the whole sea changes for a while, with a warning first. Each change makes some food scarce, so a large family has to be spread out or suited to it.
   warn, last, calm = seconds of warning, of the change itself, and of quiet water before the next warning. first = how soon the first warning can come once you hold a feeding ground or reach stage `from`
   patience = seconds that hungry mates wait before the first one leaves, and leave = seconds between one leaving and the next. floor = the fewest mates that hunger leaves you with
   back = seconds between births while the family wins back the mates it lost, finish = how many changes to live through before you can reach the shore
   giveUp = how likely it is, from 0 to 1, that a hungry rival colony leaves one of its grounds during a change */
export const SEA = { warn: 60, last: 150, calm: 90, first: 45, from: 3, patience: 40, leave: 20, floor: 2, back: 14, finish: 2, giveUp: .7 };
// algae and prey = how much food is left in each region (open includes your home, 1 is the usual amount). worst = the ground that suffers twice as much
// pal = the water colour, tint = how strongly it shows. hunters, dark, dna, slow and poison change the water itself
// helps = what to tell the player, parts and shapes = what the young are more likely to be born with, suits = how well a cell copes, from 0 (badly) to 1. A well suited family loses half as much food
const some = (n, most) => Math.max(0, Math.min(1, n / most)), sight = s => some(s.view - 1, .25) * .7 + some(s.feelers + s.whisker, 2) * .3;
export const SEAS = {
  clouded: { name: 'Clouded sea', soon: 'The water is turning cloudy', note: 'Algae is fading in the shallows and the weed forest.', born: 'Born in the clouded sea', helps: 'Good eyes, feelers and whiskers, to find what food is left.', parts: ['eye', 'stalk', 'feeler', 'whisker'], shapes: [],
    algae: { open: .8, shallows: .5, forest: .5 }, prey: { open: .8, shallows: .8, forest: .8 }, pal: ['#d9d2a6', '#8a8f6a', '#3c4a3a'], tint: .72, suits: sight },
  erupting: { name: 'Erupting vents', soon: 'The vents are rumbling', note: 'Food is dying in the vent field, and poison is spreading towards your home.', born: 'Born while the vents erupted', helps: 'A toxin sac, shell and a tough body.', parts: ['toxin', 'plate'], shapes: ['round', 'broad'],
    algae: { open: .8, vents: .5, shallows: 1.25 }, prey: { open: .8, vents: .5 }, worst: 'chimneys', poison: true, pal: ['#ffc078', '#b8683a', '#4a1f1c'], tint: .75, suits: s => some(s.toxin, 1.6) * .6 + some(s.tough - 1.75, .9) * .5 },
  cold: { name: 'Cold sea', soon: 'The water is getting colder', note: 'There is less food everywhere but the vents, and everything swims more slowly.', born: 'Born in the cold sea', helps: 'A round, broad body, a strong tail, or holding Warm Chimneys.', parts: ['flagellum'], shapes: ['round', 'broad'],
    algae: { open: .65, shallows: .67, forest: .67, deep: .67 }, prey: { open: .65, shallows: .67, forest: .67, deep: .67 }, warm: 'chimneys', slow: .88, pal: ['#eaf6ff', '#8fb8d8', '#2d4a78'], tint: .72, suits: (s, c) => some(1.15 - c.len, .3) * .4 + some(((c.fw || 1) + (c.mw || 1) + (c.bw || 1)) / 3 - 1, .3) * .4 + some(s.speed / 4.2 - 1.22, .4) * .4 },
  hunters: { name: 'Hunters gather', soon: 'Hunters are gathering', note: 'More hunters roam, and there is less prey for your family.', born: 'Born among hunters', helps: 'Spikes, quills, shell and horns.', parts: ['spike', 'quill', 'plate', 'horn'], shapes: ['broad'],
    algae: { open: .8, shallows: .8 }, prey: { open: .6, shallows: .67, forest: .67, vents: .67 }, hunters: 1.8, pal: ['#ff8a90', '#96263e', '#2c0716'], tint: .7, suits: s => some(s.spikes + s.quill * 2, 5) * .5 + some(s.plates, 3) * .4 + some(s.horn, 1) * .3 },
  dark: { name: 'Dark sea', soon: 'The light is fading', note: 'Darkness reaches all the way home. Algae fades, but DNA is worth more.', born: 'Born in the dark sea', helps: 'Eyes, feelers, whiskers and lamps.', parts: ['eye', 'stalk', 'feeler', 'whisker', 'lamp'], shapes: [],
    algae: { open: .65, shallows: .6, forest: .6 }, prey: { open: .8, shallows: .8 }, worst: 'meadow', dark: .8, dna: 1.5, pal: ['#4a5a98', '#1a2358', '#070a24'], tint: .8, suits: s => Math.min(1, sight(s) + some(s.lamp, 1.6) * .5) },
};
// what a save remembers about the sea: phase is 'calm', 'warn' or 'on', t the seconds left of it, lived how many changes you have come through and lost the mates still to win back
export const loadSea = q => ({ begun: false, phase: 'calm', kind: null, last: null, t: SEA.first, lived: 0, lost: 0, met: [], ...(q && ['calm', 'warn', 'on'].includes(q.phase) && isFinite(q.t) && (q.phase === 'calm' || SEAS[q.kind]) ? q : {}) });

/* ---------- the ending ----------
   Everything the ending says and where it happens. Add, remove or reword lines freely: each one is shown in turn. */
export const SHORE = { at: [62, 152], reach: 11, size: 34 };   // place on the map and size, in body lengths
export const ENDING = {
  call: ['The tide is turning', 'Follow the gold arrow up through the shallows to the shore.'],
  lines: ['The water is thin here, and warm.', 'You began as a speck in a single drop.', 'Now the whole pool moves aside to let you pass.', 'Beyond the light there is something new to stand on.'],
  title: 'You reached the shore', text: 'The tide pool is yours. What comes next is waiting above the waterline.',
};

/* ---------- the player's cell ---------- */
// slots = how many parts fit at each growth stage (a mirrored pair counts once)
export const SLOTS = [6, 8, 10, 13, 16];
export const PARTS = {
  filter: { name: 'Filter mouth', group: 'Mouths', cost: 15, at: 0, text: 'Sweeps up algae.', more: 'Gets more out of every bite of algae.' },
  jaw: { name: 'Jaws', group: 'Mouths', cost: 20, at: 0, text: 'Bites cells and eats meat.', more: 'Bites harder.' },
  proboscis: { name: 'Proboscis', group: 'Mouths', cost: 40, at: 0, text: 'Eats algae and meat, with a weak sting.', more: 'Stings harder and drinks more from every meal.', from: 'gulper' },
  beak: { name: 'Beak', group: 'Mouths', cost: 40, at: 0, text: 'Eats meat, and cracks shell in one bite.', more: 'Bites harder.', from: 'snatcher' },
  flagellum: { name: 'Flagellum', group: 'Movement', cost: 20, at: 2.75, text: 'Swim faster. Works best at the back.', more: 'Swims faster.' },
  cilia: { name: 'Cilia', group: 'Movement', cost: 20, at: 1.6, text: 'Turn and speed up more sharply.', more: 'Turns and speeds up more sharply.', from: 'pufflet' },
  jet: { name: 'Jet', group: 'Movement', cost: 35, at: 3.1416, text: 'Stronger boosts for a little less energy.', more: 'Boosts are stronger and cost less.', from: 'razorfin' },
  fin: { name: 'Side fin', group: 'Movement', cost: 25, at: 1.5, text: 'Grips the water, so you slide less in turns.', more: 'Grips the water better in turns.', from: 'dartling' },
  spike: { name: 'Spike', group: 'Defence', cost: 15, at: 1.9, text: 'Hurts what touches it and stops bites there.', more: 'Covers more of the body and hurts more.' },
  plate: { name: 'Shell plate', group: 'Defence', cost: 25, at: 2.2, text: 'Blocks hits on its side until it cracks. It grows back.', more: 'Covers more of the body.', from: 'thornback' },
  horn: { name: 'Ram horn', group: 'Defence', cost: 35, at: 0, text: 'Dash into things to hit much harder.', more: 'Rams harder and covers more.', from: 'ramhorn' },
  toxin: { name: 'Toxin sac', group: 'Abilities', cost: 35, at: 2.45, text: 'Releases a cloud of poison.', more: 'Bigger, stronger poison clouds.', from: 'veil' },
  zap: { name: 'Shock organ', group: 'Abilities', cost: 45, at: 1.2, text: 'Stuns everything nearby.', more: 'Shocks harder and reaches further.', from: 'ironbloom' },
  eye: { name: 'Round eye', group: 'Senses', cost: 10, at: .75, text: 'See further.', more: 'Sees further.' },
  stalk: { name: 'Stalk eye', group: 'Senses', cost: 25, at: .9, text: 'See much further.', more: 'Sees further.', from: 'mantle' },
  feeler: { name: 'Feelers', group: 'Senses', cost: 20, at: .5, text: 'Show weak spots from further away.', more: 'Shows weak spots from further away.', from: 'splitter' },
  lamp: { name: 'Lamp', group: 'Senses', cost: 30, at: 1.2, text: 'Lights your way in the dark.', more: 'Lights more of the dark.', from: 'glimmer' },
  // What these do is in js/powers.js and how they look is in js/models.js. To drop one, delete its line here: saves that used it lose the part and carry on.
  whirl: { name: 'Whirl crown', group: 'Mouths', cost: 30, at: 0, text: 'Eats algae and pulls it towards you. Pulls poison in too.', more: 'Pulls from further away.', from: 'mote' },
  skirt: { name: 'Ripple skirt', group: 'Movement', cost: 35, at: 1.5, text: 'Hold X or the right mouse button to swim any way without turning. Its sides are soft.', more: 'Swims sideways faster.', zone: 'shallows' },
  quill: { name: 'Hinged quills', group: 'Defence', cost: 35, at: 2, text: 'Lie flat until you are bitten there, then spring up as spikes.', more: 'Stay up for longer and cover more.', from: 'needler' },
  decoy: { name: 'Breakaway tail', group: 'Defence', cost: 30, at: 3.1416, text: 'A false head that hunters go for. It snaps off and keeps them busy, then grows back.', more: 'Grows back sooner.', zone: 'open' },
  plume: { name: 'Scent plume', group: 'Abilities', cost: 35, at: .85, text: 'Draws small cells to you. Hunters smell it too.', more: 'The scent carries further.', from: 'lantern' },
  whisker: { name: 'Ripple whiskers', group: 'Senses', cost: 25, at: 1, text: 'Feel cells moving beyond the edge of the screen, but not ones lying still.', more: 'Feel cells from further away.', from: 'colossus' },
};
// abilities are used with a key each, E and Q, so a cell can use two at a time. The words go on the buttons
export const ABILITIES = { toxin: 'Poison', zap: 'Shock', plume: 'Scent' };
// which ability is on E and which on Q. The player's choice comes first (cell.keys), and any key left over is filled in
export function abilityKeys(cell) {
  const own = Object.keys(ABILITIES).filter(t => cell.parts.some(p => p.t === t)), keys = [0, 1].map(i => own.includes(cell.keys?.[i]) ? cell.keys[i] : null); if (keys[0] === keys[1]) keys[1] = null;
  ['toxin', 'zap'].forEach((t, i) => { if (!keys[i] && own.includes(t) && !keys.includes(t)) keys[i] = t; }); for (const t of own) if (!keys.includes(t) && keys.includes(null)) keys[keys.indexOf(null)] = t; return keys;
}
export const START_PARTS = ['filter', 'jaw', 'flagellum', 'spike', 'eye'];
export const SWATCHES = ['#eaf77a', '#8fe04c', '#2fa866', '#7ff0d4', '#7fd4ff', '#3d7bff', '#6a4fd8', '#c79bff', '#ff8fd0', '#ef4a4a', '#ff8a4c', '#ffd25e', '#fff4dc', '#3a2a55'];
export const PATTERNS = [['Plain', 0], ['Spots', 1], ['Stripes', 2], ['Rings', 3], ['Fade', 4], ['Speckles', 5], ['Swirl', 6], ['Tiger', 7], ['Patches', 8], ['Chevrons', 9], ['Eyespots', 10]];
export const startCell = diet => diet === 'meat'
  ? { len: 1.2, taper: .22, lump: 0, freq: 6, a: '#ffc27a', b: '#ef4a4a', pat: 2, parts: [{ t: 'jaw', a: 0 }, { t: 'flagellum', a: Math.PI }, { t: 'eye', a: .75 }] }
  : { len: 1.15, taper: .12, lump: 0, freq: 6, a: '#eaf77a', b: '#58b83a', pat: 1, parts: [{ t: 'filter', a: 0 }, { t: 'flagellum', a: Math.PI }, { t: 'eye', a: .75 }] };
export const single = p => Math.abs(p.a) < .01 || Math.abs(p.a) > 3.13;           // on the centre line, so not mirrored
// a cell has one mouth, so a mouth never comes as a pair and a new one takes the place of the old
export const isMouth = t => PARTS[t]?.group === 'Mouths', mouthOf = c => c.parts.findIndex(p => isMouth(p.t));
const GRAZERS = ['filter', 'whirl', 'proboscis'], BITERS = ['jaw', 'beak', 'proboscis'];
// leaves one mouth on a cell from an older save and returns the parts that were taken off. One that ate both algae and meat still does
export function oneMouth(c) {
  const M = c.parts.filter(p => isMouth(p.t)); if (M.length < 2) return []; const top = [...M].sort((a, b) => (b.g || 0) - (a.g || 0)), both = M.some(p => GRAZERS.includes(p.t)) && M.some(p => BITERS.includes(p.t));
  const keep = (both && top.find(p => p.t === 'proboscis')) || top[0]; keep.a = Math.min(...M.map(p => Math.abs(p.a))); if (both) keep.t = 'proboscis'; const off = M.filter(p => p !== keep); c.parts = c.parts.filter(p => !off.includes(p)); return off;
}
export const sides = p => single(p) || p.solo || isMouth(p.t) ? [1] : [1, -1];     // which copies of a part exist
export const costOf = p => p.solo && !single(p) ? Math.ceil(PARTS[p.t].cost * .6) : PARTS[p.t].cost;
// a part inherited from your parents is worth half its price
export const worth = p => p.n ? Math.floor(costOf(p) / 2) : costOf(p);
// parts can grow stronger over generations, up to MAXG steps. each step makes a part bigger and better by STEP
export const MAXG = 3, STEP = .15, grown = p => 1 + STEP * (p.g || 0), sizeOf = p => (p.s || 1) * grown(p);
export const SIZES = { len: [.85, 1.75], wide: [.7, 1.4] };   // how far a body can be stretched
export const slotsUsed = c => c.parts.length;

export const FLAT = 1e9;   // armour that is not there until something raises it
// where a cell is protected, as angles around its body (0 is the front). Anything not covered is a weak spot.
export function armourOf(look) {
  const out = [], add = (k, a, w) => out.push({ k, a, w, hp: 3, t: 0 }), both = (k, a, w) => { add(k, a, w); if (a > .01 && a < 3.13) add(k, -a, w); };
  if (look.parts) { for (const p of look.parts) { const z = sizeOf(p); if (p.t === 'spike' || p.t === 'horn') sides(p).forEach(q => add('spike', p.a * q, .24 + .08 * z)); if (p.t === 'plate') sides(p).forEach(q => add('plate', p.a * q, .46 * z)); if (p.t === 'quill') sides(p).forEach(q => out.push({ k: 'spike', a: p.a * q, w: .5 + .1 * z, hp: 3, t: FLAT, part: p, side: q })); if (p.t === 'decoy') sides(p).forEach(q => out.push({ k: 'decoy', a: p.a * q, w: .3 + .12 * z, hp: 1, t: 0, part: p, side: q })); } return out; }
  const n = look.spikes || 0; for (let k = 0; k < n; k++) add('spike', angleIn(.75 + (k + .5) / n * (Math.PI * 2 - 1.5)), .3); for (const a of look.plates || []) both('plate', a, .46); if (look.horns) add('spike', 0, .3); if (look.tails > 4) add('spike', Math.PI, 1.1); return out;
}
const angleIn = a => Math.atan2(Math.sin(a), Math.cos(a));

// turns a design into the numbers the game plays with
export function cellStats(c) {
  const amount = p => (sides(p).length > 1 ? 1.6 : 1) * sizeOf(p), n = t => c.parts.filter(p => p.t === t).reduce((s, p) => s + amount(p), 0);
  const push = c.parts.filter(p => p.t === 'flagellum').reduce((s, p) => s + amount(p) * (Math.abs(p.a) > 1.7 ? 1 : .45), 0), plates = n('plate'), slim = c.len - 1.15, wide = ((c.fw || 1) + (c.mw || 1) + (c.bw || 1)) / 3 - 1, bulk = c.parts.reduce((s, p) => s + (p.t === 'flagellum' ? 0 : ((p.s || 1) - 1) * sides(p).length), 0);
  const s = { speed: 4.2 * (1 + .24 * Math.pow(push, .75)) * (1 + slim * .22) * (1 - wide * .3) * Math.max(.8, 1 - .035 * bulk) * Math.pow(.96, plates), turn: 5 * (1 + .3 * Math.pow(n('cilia'), .7)) * (1 - slim * .35), accel: 3.2 * (1 + .28 * Math.pow(n('cilia'), .7)),
    tough: 1.75 * (1 - slim * .3) * (1 + wide * .4) * (1 + .1 * plates), view: Math.min(1.5, .9 + .065 * n('eye') + .13 * n('stalk')), dashCost: DASH.cost * Math.pow(DASH.saves, Math.min(2, n('jet'))), dashPow: DASH.power + DASH.jet * Math.min(2, n('jet')), toxin: n('toxin'), zap: n('zap'), spikes: n('spike'), plates };
  // the best mouth of each kind decides how much stronger bites and meals are
  const best = (...t) => Math.max(1, ...c.parts.filter(p => t.includes(p.t)).map(grown)); s.graze = best('filter', 'proboscis', 'whirl'); s.sharp = best('spike', 'horn');
  s.plant = n('filter') + n('proboscis') + n('whirl') > 0; for (const t of ['whirl', 'skirt', 'quill', 'decoy', 'plume', 'whisker']) s[t] = n(t); s.meat = n('jaw') + n('proboscis') + n('beak') > 0; s.fins = n('fin'); s.horn = n('horn'); s.feelers = n('feeler'); s.lamp = n('lamp'); s.power = (n('jaw') + n('beak') ? 1 + .25 * Math.min(2, n('jaw') + n('beak') - 1) : 0) || (n('proboscis') ? .5 : 0); s.power *= best('jaw', 'beak', 'proboscis');
  return s;
}

// everything a run needs to remember about its family
export const freshFamily = () => ({ kin: [], dormant: [], life: {}, used: {}, brood: false, next: .5, clutch: null, line: '', base: null, traits: [], elder: null, branches: {}, as: null, main: null });

// brings saves from the first version (which had simple mutations) up to date
export function upgradeSave(s) {
  if (!s || !(s.stage >= 0 && s.stage < 5) || !['plant', 'meat'].includes(s.diet) || !Array.isArray(s.seen)) return null;
  if (!s.cell) {
    s.cell = startCell(s.diet); s.unlocked = [...START_PARTS]; const add = (t, a) => { s.cell.parts.push({ t, a }); if (!s.unlocked.includes(t)) s.unlocked.push(t); }, seen = {};
    for (const m of s.muts || []) { const k = seen[m] = (seen[m] || 0) + 1; ({ spikes: () => { add('spike', k > 1 ? 1.2 : 1.7); add('spike', k > 1 ? 2 : 2.5); }, tail: () => add('flagellum', k > 1 ? 2.45 : 2.8), hide: () => add('plate', k > 1 ? 1.4 : 2.2), cilia: () => add('cilia', 1.55), eye: () => add('eye', 0), toxin: () => add('toxin', 2.4), store: () => { s.dna += 35; }, omni: () => add(s.diet === 'meat' ? 'filter' : 'jaw', .35) })[m]?.(); }
    delete s.muts;
  }
  if (!s.geo || !isFinite(s.geo.x + s.geo.y)) s.geo = { x: 0, y: 0 }; if (!Array.isArray(s.zones)) s.zones = ['open'];
  if (s.home?.at && !(s.home.at.length === 2 && isFinite(s.home.at[0] + s.home.at[1]))) delete s.home.at; if (s.home && !SITES[s.home.site]) delete s.home.site; if (!Array.isArray(s.found)) s.found = []; s.found = s.found.filter(k => SITES[k]); if (s.lit && !SITES[s.lit]) s.lit = false;
  if (!s.home) s.home = { level: Math.min(5, s.stage + 1), mates: HOME.mates[Math.min(4, s.stage)] };
  const fresh = newRivals(); if (!s.rivals) s.rivals = fresh; for (const k in fresh) if (!s.rivals[k] || !isFinite(s.rivals[k].level + s.rivals[k].guards + s.rivals[k].mood)) s.rivals[k] = fresh[k];
  // saves from before generations: each shape the cell once had becomes an ancestor
  if (!Array.isArray(s.tree) || !s.tree.length) { const now = { stage: s.stage, diet: s.diet, cell: JSON.parse(JSON.stringify(s.cell)) }, old = Array.isArray(s.forms) ? s.forms.filter(f => Array.isArray(f?.cell?.parts)) : []; old[Math.max(0, old.length - 1)] = now; s.tree = old.map((f, i) => ({ gen: i + 1, stage: f.stage, diet: f.diet, cell: f.cell })); }
  delete s.forms; const kin = freshFamily(); for (const k in kin) if (s[k] == null || Array.isArray(s[k]) !== Array.isArray(kin[k])) s[k] = kin[k]; s.traits = s.traits.filter(p => PARTS[p?.t] && !isMouth(p.t));
  // branches: anything that does not add up is dropped, and you are your main line again
  const good = c => Array.isArray(c?.parts) && c.parts.some(p => PARTS[p?.t]) && c.parts.every(p => isFinite(p?.a)); s.branches = Object.fromEntries(Object.entries(s.branches || {}).filter(([k, b]) => BRANCHES[k] && good(b?.cell)).map(([k, b]) => [k, { ...b, log: Array.isArray(b.log) ? b.log : [] }]));
  if (s.as && !(s.branches[s.as] && good(s.main?.cell))) { if (good(s.main?.cell)) { s.cell = s.main.cell; s.base = s.main.base; } s.as = null; } if (!s.as) s.as = s.main = null;
  if (!Array.isArray(s.cell.parts) || s.cell.parts.some(p => !isFinite(p.a)) || !Array.isArray(s.unlocked)) return null;
  return forget(s) ? s : null;
}
// takes parts that are no longer in the game out of a save, so that dropping a part never costs anyone their game
function forget(s) {
  const known = p => !!PARTS[p?.t], gene = g => !!g && (g.k === 'shape' || known(g)); s.cell.parts = s.cell.parts.filter(known); if (!s.cell.parts.length) return false;
  for (const c of [s.cell, s.base, s.elder, s.main?.cell, s.main?.base, ...Object.values(s.branches).map(b => b.cell), ...s.tree.map(f => f.cell)]) if (Array.isArray(c?.parts)) { c.parts = c.parts.filter(known); if (!c.parts.some(p => PARTS[p.t].group === 'Mouths')) c.parts.push({ t: s.diet === 'meat' ? 'jaw' : 'filter', a: 0 }); }
  for (const c of [s.cell, s.base, s.elder, s.main?.cell, s.main?.base, ...Object.values(s.branches).map(b => b.cell), ...s.tree.map(f => f.cell)]) if (c) cleanStyle(c);
  // from before a cell had only one mouth: what is taken off the cell you play is paid back
  for (const c of [s.cell, s.base, s.elder, s.main?.cell, s.main?.base, ...Object.values(s.branches).map(b => b.cell), ...s.tree.map(f => f.cell)]) if (Array.isArray(c?.parts)) { const off = oneMouth(c); if (c === s.cell && off.length) { s.dna = (s.dna || 0) + off.reduce((n, p) => n + PARTS[p.t].cost, 0); const t = c.parts[mouthOf(c)].t; if (!s.unlocked.includes(t)) s.unlocked.push(t); } }
  for (const q of s.kin) if (q?.gene?.k === 'extra' && isMouth(q.gene.t)) q.gene.k = 'strong';
  s.unlocked = s.unlocked.filter(t => PARTS[t]); s.dormant = s.dormant.filter(known); s.kin = s.kin.filter(q => gene(q.gene)); if (s.clutch && ![s.clutch.you, s.clutch.mate, s.clutch.egg || s.clutch.you].every(gene)) s.clutch = null;
  return true;
}

// how harsh the water is
export const CHALLENGE = {   // lurk: hunters at a feeding bed; prowl: hunters come for your newborns; visit: about how many seconds at home between hostile visitors; roam, roamEye and roamChase: the gaps between giant hunters before you have a home, how quickly they notice you and how long they chase
  calm: { name: 'Calm', bite: .16, dmg: .7, hunger: 1, chasers: 1, big: 1, lunge: 4.5, heal: 1.4, lurk: .7, prowl: false, visit: 170, roam: 1.7, roamEye: .6, roamChase: .6 },
  normal: { name: 'Normal', bite: .36, dmg: 1.25, hunger: 1.6, chasers: 2, big: 4, lunge: 2.3, heal: .6, lurk: 1.2, prowl: true, visit: 95, roam: 1, roamEye: 1, roamChase: 1 },
  fierce: { name: 'Fierce', bite: .46, dmg: 2.05, hunger: 2.2, chasers: 5, big: 6, lunge: 1.6, heal: .4, lurk: 2, prowl: true, visit: 60, roam: .7, roamEye: 1.4, roamChase: 1.3 },
};
