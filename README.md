# Abyss (working title: First Drop)

A 3D evolution game that runs in the browser. You start as a speck in a tide pool, eat algae or meat, survive until you find a first home, raise a family there, redesign your cell in a 3D editor, deal with four rival colonies, and finally swim for the shore.

## Playing it

The game is plain web files with nothing to install or build, but browsers only load it from a web address, not by double-clicking the file. From this folder, run either of these:

    python3 -m http.server 8000
    npx serve -l 8000

Then open http://localhost:8000.

| Action | Control |
| --- | --- |
| Swim | Mouse, WASD or arrow keys, a game controller, or drag on a touchscreen |
| Dash | Click, Space or Shift |
| Zoom | Mouse wheel, + and -, or pinch |
| Call a mate, once you can have young | F |
| Change your look, at your reef | C |
| Shape your reef, when you are at home | B, or the Shape reef button |
| Settle in your first home, expand the reef, offer a gift, leave a mate on a ground, or settle a branch | G |
| Swap to a branch of your family, or back | T |
| Rally mates | R |
| Open the map | M, or tap the small map |
| Use an ability, such as poison, shock or scent | E, Q. You choose which goes where in the creator |
| Swim without turning, with a Ripple skirt | Hold X or the right mouse button |
| Pause | Esc |

The game follows whichever you used last, the keys or the mouse. To lock it to one, use Steering in the settings.

Bites only count on soft spots, which pulse pink on nearby cells. Spikes hurt whoever bites them, and shell blocks hits until it cracks. Spike against spike hurts nobody: both cells are thrown back and lose their balance for a moment.

Small cells are swallowed whole. On anything bigger your jaws latch on, and a piece tears off after about a second, or sooner if you pull away or dash. It can shake you loose by biting back, so go for its side or back. Hunters can latch onto you too: dash to break free.

Cells have weight. Big ones shove small ones aside, shell makes a cell heavier, and a glancing hit spins both.

You start alone, in an ocean with nothing in it but food and things that eat you. Giant hunters pass now and then. A `?` over one fills up as it notices you, and `!` means it is coming. Swim between rocks, or keep still in the weeds, and it loses you. The first time you meet a kind of cell, a label says whether it hunts you.

Four places could be your first home, and each is good at something and bad at something. Once you have found two of them and your growth bar is nearly full, press G beside one to settle there. Stay close for about 25 seconds while your coral takes root. Something else will want the place too. Until you have a home you can't have young and no one raids you, and when you die your next egg hatches in a rock shelter nearby. The places are in `SITES`, the rocks in `SHELTERS` and the giants in `ROAM`, all in `js/data.js`.

You can have young twice in each growth stage: at half growth, and when fully grown. Swim up to a mate whose difference you like and call it. Three young hatch, you choose one, and then shape it in the creator. The gallery keeps your family tree.

Your home feeds about five mates, depending on where it is. For a larger family you need feeding grounds, which appear on your map (M) when your reef reaches level 3. Eight of them lie around the drop. Creatures guard three, and the champions of rival colonies guard five. A guardian stays on its ground, heals if you leave, and grows as you do. Wait until it is worn out, then bite or ram it. Win, and a mate moves in to look after the ground. Bring more mates and press G to leave them there too. Allies share their grounds.

Your home reef is yours to shape. Press B while you are there, and the sea waits while you work. Drag things from the shelf into your reef, move or turn the coral that is already there, and choose its colours and shape. Buildings cost DNA and do something: an algae garden or a drift net feeds one more mate, a nursery holds one more, a weed thicket hides you, a warm spring heals, thorns and stinging anemones hurt raiders, and a lantern gives light. Most also have a drawback, written on their card. Decorations are only for looks. A bigger reef has room for more, and three buildings with the same purpose (food, raising young or defence) give the reef a speciality. Anything you put away is kept, and costs nothing to place again.

Hostile colonies can attack your reef or a ground you hold. You get a warning, and if you can't get there in time, the mates there fight alone. To reach the shore, grow to your full size, hold or share three grounds, and live through two changes of the sea.

Once your reef reaches level 3, a goliath can turn up: a cell so large that one bite does nothing to it. It is marked on the map. It takes a pack of five, counting you, so rally your mates at home (R) first. Swim into its side to hold on, and your mates grab hold too. With five or more holding on it is pinned and loses health. With fewer it heals. When it shudders it is about to shake you off or sweep round, so dash away, and your mates let go when you do. If it misses you it is worn out for a few seconds, which is the time to go back in. Mates lost in the fight stay lost. Beating one gives DNA, a new part and a feast, and another comes later somewhere else. Goliaths are optional: the ending does not need one. The numbers are at the top of `js/goliath.js`.

A line at the top of the screen always says what a good next step is, and what the ending still needs. When a feeding ground comes next, a blue arrow points to one, unless you have marked another place on the map. The pause screen and the map show the whole journey. Turn the line and the suggested arrow off with "Show what to do next" in Settings.

About every five minutes the sea changes for a while: it clouds over, turns cold or goes dark, the vents erupt, or hunters gather. You get a minute's warning, and the map shows which places will have less food. If there is not enough, mates leave one by one, the least suited first, but never below two, and the family grows back afterwards. Holding more grounds helps, and so does a cell that suits the change. Young born during a change often have something that helps. Rival colonies go hungry too: they may leave a ground, and gifts count double. A colony that loses to you learns from how you fought.

Part of your family can settle at a rival reef you have taken or made friends with. It needs three grown mates at home: press G at that reef and two of them start a branch there. Each branch slowly adapts to its region, sends you DNA and looks after your grounds nearby. Press T at its reef to play as the branch, and T there or at home to go back to your main line.

The two young you don't choose join your reef and need about a minute to grow up. Defend them: a hunter may come for them. Newborns copy mates that are still alive, so useful differences spread. A part your family has carried for three generations becomes a family trait that every mate has. When you die, a relative from the reef carries on.

Progress is saved in the browser.

## What is where

| Path | Contents |
| --- | --- |
| `js/data.js` | Species, parts, growth stages, places, rivals and the ending text. Most tuning happens here. |
| `js/game.js` | The simulation: survival, fighting, behaviour, reefs and raids |
| `js/grounds.js` | Feeding grounds: guardians, keepers, food for the family, and attacks on them |
| `js/seas.js` | Changes of the sea: warnings, food, and the family shrinking and recovering |
| `js/beds.js` | Feeding beds: where algae grows on leaves, how it grows back, and the hunters that circle there |
| `js/physics.js` | How cells knock into each other: weight, bounce, spin, real body shapes, and spikes meeting spikes |
| `js/grip.js` | Jaws that latch on, and tearing a piece off |
| `js/goliath.js` | Goliaths: where they live, holding on as a pack, their attacks and the reward. Its numbers are at the top |
| `js/goliath-hud.js` | What you see and hear on screen in that fight |
| `js/goliath-music.js` | The music of that fight. To use a recording instead, put the file in `audio/` and set `RECORDING` at the top to its name, such as `'audio/goliath.mp3'` |
| `js/rivals.js` | How rival colonies go hungry, and learn from losing to you |
| `js/branches.js` | Branches of the family: settling, adapting and playing as one |
| `js/atlas.js` | The big map |
| `js/goals.js` | What to do next: the line at the top of the screen, which feeding ground the arrow suggests, and the journey list |
| `js/cell.js` | Builds and animates every cell |
| `js/species.js` | How solid and textured the wild cells are, and the species that each new game invents for itself |
| `js/powers.js` | What the newer parts do: Whirl crown, Ripple skirt, Hinged quills, Breakaway tail, Scent plume and Ripple whiskers |
| `js/models.js` | The shapes of those parts |
| `js/style.js` | What is only for looks: surfaces, eye styles and trims |
| `js/trims.js` | The shapes of trims and eye styles |
| `js/world.js` | Water, lighting, particles, reefs and camera |
| `js/coral.js` | Where the coral of each reef stands, what makes it solid, and how cells find their way round it |
| `js/shape.js` | Shaping your home reef: everything you can build, what it costs and does, colours, and where things fit |
| `js/shaper.js` | The screen where you shape it |
| `js/homestead.js` | Makes what you built do its work in the game |
| `js/structures.js` | How each building and decoration looks |
| `js/family.js` | Generations: how traits are inherited, how mutations happen, and the odds |
| `js/birth.js` | The screen where you choose one of three young |
| `js/editor.js` | The cell editor |
| `js/gallery.js` | The species gallery and the family tree |
| `js/audio.js` | Generated music and sound effects |
| `js/opening.js` | The hatching scene from Chapter 1. To watch it on its own, open `/opening.html` |
| `js/intro.js` | Plays that scene when a new game starts, and fades from it into the game |
| `js/opening-times.js` | When each thing in that scene happens, and its words |
| `js/score.js` | The written music, for that scene and for reaching the shore, played with the recordings in `audio/` |
| `js/main.js` | Menus, on-screen display, controls and saving |
| `vendor/` | Three.js (MIT licence, see `vendor/three-LICENSE.txt`) |
| `tests/unit/`, `tests/browser/` | The automatic checks, described below |
| `tests/*.mjs` | Older automated players, run by hand for balance and pictures. They need Playwright and expect the game at `~/cellgame`. |
| `docs/story-brief.pdf` | The story the game is growing towards |

## Automatic checks

Every pull request is checked by GitHub before it is merged, and main is checked again after each merge. A green tick means everything passed. A red cross means something is broken, so do not merge until it is fixed.

The checks open the real game in a browser and play it: starting out, swimming, eating, growing up, designing a cell, saving, dying, the ending, and a phone-sized screen. An automatic player also spends eight minutes of game time as each kind of eater, looking for anything that breaks. They cannot tell whether the game is fun or looks right, which still needs a person.

To run them on a computer with Node.js 22 or later:

    npm install
    npx playwright install chromium
    npm test

A change to how the game works should come with a change to its checks, in the same pull request.
