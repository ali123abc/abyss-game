# Abyss (working title: First Drop)

A 3D evolution game that runs in the browser. You start as a speck in a tide pool, eat algae or meat, redesign your cell in a 3D editor, raise a family on a home reef, deal with four rival colonies, and finally swim for the shore.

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
| Change your colours, at your reef | C |
| Expand the reef, or offer a gift | G |
| Rally mates | R |
| Poison, shock | E, Q (once your cell has the parts) |
| Pause | Esc |

The game follows whichever you used last, the keys or the mouse. To lock it to one, use Steering in the settings.

Bites only count on soft spots, which pulse pink on nearby cells. Spikes hurt whoever bites them, and shell blocks hits until it cracks.

You can have young twice in each growth stage: at half growth, and when fully grown. Swim up to a mate whose difference you like and call it. Three young hatch, you choose one, and then shape it in the creator. The gallery keeps your family tree.

The two young you don't choose join your reef and need about a minute to grow up. Defend them: a hunter may come for them. Newborns copy mates that are still alive, so useful differences spread. A part your family has carried for three generations becomes a family trait that every mate has. When you die, a relative from the reef carries on.

Progress is saved in the browser.

## What is where

| Path | Contents |
| --- | --- |
| `js/data.js` | Species, parts, growth stages, places, rivals and the ending text. Most tuning happens here. |
| `js/game.js` | The simulation: survival, fighting, behaviour, reefs and raids |
| `js/cell.js` | Builds and animates every cell |
| `js/world.js` | Water, lighting, particles, reefs and camera |
| `js/family.js` | Generations: how traits are inherited, how mutations happen, and the odds |
| `js/birth.js` | The screen where you choose one of three young |
| `js/editor.js` | The cell editor |
| `js/gallery.js` | The species gallery and the family tree |
| `js/audio.js` | Generated music and sound effects |
| `js/opening.js` | The hatching scene from Chapter 1. To watch it on its own, open `/opening.html` |
| `js/intro.js` | Plays that scene when a new game starts, and fades from it into the game |
| `js/opening-times.js` | When each thing in that scene happens, and its words |
| `js/score.js` | The music of that scene, played with the recordings in `audio/` |
| `js/main.js` | Menus, on-screen display, controls and saving |
| `vendor/` | Three.js (MIT licence, see `vendor/three-LICENSE.txt`) |
| `tests/` | Automated players and checks. They need Playwright and expect the game at `~/cellgame`. |
| `docs/story-brief.pdf` | The story the game is growing towards |
