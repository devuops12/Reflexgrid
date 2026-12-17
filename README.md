# ReflexGrid

A simple 3x3 reaction game I built for mobile browsers. Tap the glowing tile before the timer bar runs out. Each hit adds a point, speeds things up slightly every 5 points, and plays a quick sound effect.

## Features
- 3x3 grid made for touch screens
- Countdown timer bar that shrinks each round
- Speed increases every 5 points
- Basic beep sound effects using the Web Audio API
- Saves your best score in the browser with `localStorage`

## How to Play
1. Open `index.html` in a browser (or use the live link).
2. Hit **Start**.
3. Tap the lit-up tile before the bar runs out.
4. Hitting the wrong tile or being too slow ends the round.

## Files
- `index.html` - layout and grid
- `style.css` - styling and active/miss states
- `game.js` - game loop, timer bar, audio, and high score saving

## Built With
Plain HTML, CSS, and vanilla JavaScript. No frameworks or external assets.

## Note on AI
AI was not used for any kind of purpose in this project.
