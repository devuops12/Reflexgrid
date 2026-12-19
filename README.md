# ReflexGrid v2.0

A fast-paced 4x4 reaction speed game built with vanilla HTML, CSS, and JavaScript.

## What's New in v2.0

- **3 Game Modes**
  - **Classic:** 30-second run with standard pacing.
  - **Sudden Death:** No timer—one miss or bomb tap ends the round.
  - **Blitz:** 60-second high-speed mode.
- **Special Tiles**
  - **Target (Blue):** +1 base point.
  - **Gold:** Vanishes faster, gives +3 base points and +1.5s bonus time.
  - **Bomb (Red):** Avoid tapping it—costs time and breaks your combo (or ends Sudden Death).
- **Combo & Fever Mode:** Chain hits for `x2`, `x3`, and `x4` multipliers. Hitting a 10+ streak triggers Fever Mode with a glowing grid and rising audio pitch.
- **Dynamic Speed:** Tile spawn windows get tighter as your score climbs.
- **Post-Game Stats:** Tracks average reaction time (ms), accuracy %, and max combo at the end of every round.
- **Per-Mode High Scores:** Saves your best score separately for each mode in `localStorage`.
- **Audio & Haptics:** Built-in Web Audio API sound effects (with a mute toggle) and vibration feedback on mobile.

## How to Play

1. Pick a mode (**Classic**, **Sudden Death**, or **Blitz**) and tap **Start Game**.
2. Tap the blue and gold tiles before they disappear.
3. Don't tap empty tiles or red bombs.
4. Keep your streak alive to build multipliers and beat your personal best.

## Running Locally

Clone the repo and open `index.html` in any browser:

```bash
git clone [https://github.com/devuops12/Reflexgrid.git](https://github.com/devuops12/Reflexgrid.git)
cd Reflexgrid
```

No build tools or dependencies required.

## Tech Stack

- HTML5
- CSS3
- Vanilla JavaScript (Web Audio API, `localStorage`, Vibration API)

## Note on AI

AI was not used for any kind of purpose in this project.
