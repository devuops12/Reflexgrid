const tiles = document.querySelectorAll('.tile');
const scoreEl = document.getElementById('score');
const highScoreEl = document.getElementById('high-score');
const statusEl = document.getElementById('status');
const startBtn = document.getElementById('start-btn');
const timerBar = document.getElementById('timer-bar');

let score = 0;
let highScore = Number(localStorage.getItem('reflexgrid-best')) || 0;
let activeIndex = -1;
let isPlaying = false;
let timer = null;
let rafId = null;
let roundStart = 0;
let delay = 1200;
let audioCtx = null;

highScoreEl.textContent = highScore;

function playBeep(freq, duration = 0.08, type = 'sine') {
if (!audioCtx) {
audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}
const osc = audioCtx.createOscillator();
const gain = audioCtx.createGain();
osc.type = type;
osc.frequency.value = freq;
gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

osc.connect(gain);
gain.connect(audioCtx.destination);
osc.start();
osc.stop(audioCtx.currentTime + duration);
}

function updateTimerBar() {
if (!isPlaying) return;
const elapsed = performance.now() - roundStart;
const remaining = Math.max(0, 1 - elapsed / delay);
timerBar.style.transform = `scaleX(${remaining})`;

if (remaining > 0) {
rafId = requestAnimationFrame(updateTimerBar);
}
}

function pickNextTile() {
clearTimeout(timer);
cancelAnimationFrame(rafId);

if (activeIndex !== -1) {
tiles[activeIndex].classList.remove('active');
}

let nextIndex;
do {
nextIndex = Math.floor(Math.random() * tiles.length);
} while (nextIndex === activeIndex);

activeIndex = nextIndex;
tiles[activeIndex].classList.add('active');

roundStart = performance.now();
timerBar.style.transform = 'scaleX(1)';
rafId = requestAnimationFrame(updateTimerBar);

timer = setTimeout(() => {
endGame('Too slow!');
}, delay);
}

function startGame() {
score = 0;
delay = 1200;
activeIndex = -1;
isPlaying = true;

scoreEl.textContent = score;
statusEl.textContent = 'Tap the glowing tile!';
startBtn.disabled = true;

tiles.forEach((tile) => tile.classList.remove('active', 'wrong'));
pickNextTile();
}

function endGame(reason, wrongTile = null) {
isPlaying = false;
clearTimeout(timer);
cancelAnimationFrame(rafId);
timerBar.style.transform = 'scaleX(0)';

playBeep(160, 0.25, 'sawtooth');

if (activeIndex !== -1) {
tiles[activeIndex].classList.remove('active');
}

if (wrongTile) {
wrongTile.classList.add('wrong');
}

if (score > highScore) {
highScore = score;
localStorage.setItem('reflexgrid-best', highScore);
highScoreEl.textContent = highScore;
statusEl.textContent = `${reason} New best: ${highScore}`;
} else {
statusEl.textContent = `${reason} Final score: ${score}`;
}

startBtn.textContent = 'Play Again';
startBtn.disabled = false;
}

tiles.forEach((tile, index) => {
tile.addEventListener('click', () => {
if (!isPlaying) return;

if (index === activeIndex) {
score += 1;
scoreEl.textContent = score;
playBeep(520 + Math.min(score * 15, 300), 0.07, 'sine');

if (score % 5 === 0 && delay > 450) {
delay -= 40;
}

pickNextTile();
} else {
endGame('Wrong tile!', tile);
}
});
});

startBtn.addEventListener('click', startGame);
