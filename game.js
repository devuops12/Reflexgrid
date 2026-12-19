const STORAGE_KEY = 'reflexgrid_highscores_v2';
const GRID_SIZE = 16;

const MODES = {
  classic: { label: 'Classic Mode', duration: 30, baseMs: 900, minMs: 420, suddenDeath: false },
  sudden: { label: 'Sudden Death', duration: null, baseMs: 850, minMs: 380, suddenDeath: true },
  blitz: { label: 'Blitz Mode', duration: 60, baseMs: 700, minMs: 340, suddenDeath: false }
};

const gridEl = document.getElementById('grid');
const scoreEl = document.getElementById('score');
const comboEl = document.getElementById('combo');
const comboCardEl = document.getElementById('combo-card');
const timerEl = document.getElementById('timer');
const highScoreEl = document.getElementById('high-score');
const soundToggleBtn = document.getElementById('sound-toggle');

const startOverlay = document.getElementById('start-overlay');
const gameoverOverlay = document.getElementById('gameover-overlay');
const modeButtons = document.querySelectorAll('.mode-btn');
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const changeModeBtn = document.getElementById('change-mode-btn');

const newBestBadge = document.getElementById('new-best-badge');
const gameoverModeEl = document.getElementById('gameover-mode');
const finalScoreEl = document.getElementById('final-score');
const statReactionEl = document.getElementById('stat-reaction');
const statAccuracyEl = document.getElementById('stat-accuracy');
const statComboEl = document.getElementById('stat-combo');

let currentMode = 'classic';
let highScores = loadHighScores();
let isPlaying = false;
let soundEnabled = true;

let score = 0;
let timeLeft = 30;
let streak = 0;
let maxStreak = 0;
let totalTaps = 0;
let goodHits = 0;
let reactionTimes = [];

let activeIndex = -1;
let activeType = null;
let tileSpawnTime = 0;

let countdownInterval = null;
let tileTimeout = null;
let audioCtx = null;

function loadHighScores() {
  const defaults = { classic: 0, sudden: 0, blitz: 0 };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved ? { ...defaults, ...saved } : defaults;
  } catch {
    return defaults;
  }
}

function saveHighScore(mode, newScore) {
  if (newScore > highScores[mode]) {
    highScores[mode] = newScore;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(highScores));
    return true;
  }
  return false;
}

function playTone(freq, duration = 0.08, type = 'sine', volume = 0.14) {
  if (!soundEnabled) return;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (!audioCtx) return;
  if (audioCtx.state === 'suspended') audioCtx.resume();

  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

  gain.gain.setValueAtTime(volume, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);

  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

function playHitSound(isGold) {
  const boost = Math.min(streak * 22, 320);
  if (isGold) {
    playTone(740 + boost, 0.09, 'triangle', 0.18);
    setTimeout(() => playTone(980 + boost, 0.12, 'triangle', 0.16), 55);
  } else {
    playTone(440 + boost, 0.07, 'sine', 0.14);
  }
}

function playMissSound() {
  playTone(150, 0.18, 'sawtooth', 0.15);
}

function vibrate(pattern) {
  if (navigator.vibrate) navigator.vibrate(pattern);
}

function buildGrid() {
  gridEl.innerHTML = '';
  for (let i = 0; i < GRID_SIZE; i++) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.dataset.index = i;
    tile.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handleTileTap(i, tile);
    });
    gridEl.appendChild(tile);
  }
}

function clearActiveTile() {
  if (activeIndex !== -1) {
    const el = gridEl.children[activeIndex];
    if (el) el.classList.remove('tile--normal', 'tile--gold', 'tile--bomb');
  }
  activeIndex = -1;
  activeType = null;
}

function showFloatText(tileEl, text, variant) {
  const span = document.createElement('span');
  span.className = `float-text float-text--${variant}`;
  span.textContent = text;
  tileEl.appendChild(span);
  span.addEventListener('animationend', () => span.remove());
}

function shakeGrid() {
  gridEl.classList.remove('shake');
  void gridEl.offsetWidth;
  gridEl.classList.add('shake');
}

function getMultiplier() {
  if (streak >= 15) return 4;
  if (streak >= 10) return 3;
  if (streak >= 5) return 2;
  return 1;
}

function updateHUD() {
  const cfg = MODES[currentMode];
  const isFever = streak >= 10;

  scoreEl.textContent = score;
  comboEl.textContent = `x${getMultiplier()}`;
  highScoreEl.textContent = highScores[currentMode];
  timerEl.textContent = cfg.duration ? `${Math.max(0, timeLeft).toFixed(1)}s` : '∞';

  gridEl.classList.toggle('fever', isFever);
  comboCardEl.classList.toggle('fever', isFever);
}

function getSpawnWindow(type) {
  const cfg = MODES[currentMode];
  let ms = cfg.baseMs - Math.min(score * 6, cfg.baseMs - cfg.minMs);
  if (type === 'gold') ms *= 0.78;
  else if (type === 'bomb') ms *= 0.9;
  return Math.max(260, Math.round(ms));
}

function rollTileType() {
  const r = Math.random();
  if (r < 0.15) return 'bomb';
  if (r < 0.25) return 'gold';
  return 'normal';
}

function spawnNextTile() {
  if (!isPlaying) return;

  clearTimeout(tileTimeout);
  const prev = activeIndex;
  clearActiveTile();

  let next;
  do {
    next = Math.floor(Math.random() * GRID_SIZE);
  } while (next === prev);

  const type = rollTileType();
  activeIndex = next;
  activeType = type;
  tileSpawnTime = performance.now();

  gridEl.children[next].classList.add(`tile--${type}`);

  tileTimeout = setTimeout(() => {
    if (!isPlaying) return;

    if (activeType === 'normal') {
      streak = 0;
      updateHUD();
      if (MODES[currentMode].suddenDeath) {
        playMissSound();
        vibrate([60, 40, 60]);
        shakeGrid();
        endGame();
        return;
      }
    }
    spawnNextTile();
  }, getSpawnWindow(type));
}

function handleTileTap(index, tileEl) {
  if (!isPlaying) return;
  totalTaps++;

  if (index !== activeIndex) {
    handleMistake(tileEl, 'MISS');
    return;
  }

  if (activeType === 'bomb') {
    handleMistake(tileEl, 'BOMB!');
    return;
  }

  reactionTimes.push(Math.round(performance.now() - tileSpawnTime));
  goodHits++;
  streak++;
  if (streak > maxStreak) maxStreak = streak;

  const isGold = activeType === 'gold';
  const gained = (isGold ? 3 : 1) * getMultiplier();
  score += gained;

  if (isGold && MODES[currentMode].duration !== null) {
    timeLeft += 1.5;
  }

  playHitSound(isGold);
  vibrate(isGold ? [15, 25, 15] : 12);
  showFloatText(tileEl, isGold ? `+${gained} & +1.5s` : `+${gained}`, isGold ? 'gold' : 'good');

  updateHUD();
  spawnNextTile();
}

function handleMistake(tileEl, label) {
  streak = 0;
  playMissSound();
  vibrate([45, 30, 45]);
  shakeGrid();
  showFloatText(tileEl, label, 'bad');

  if (MODES[currentMode].suddenDeath) {
    updateHUD();
    endGame();
    return;
  }

  timeLeft = Math.max(0, timeLeft - 1.5);
  updateHUD();

  if (timeLeft <= 0) {
    endGame();
  } else if (label === 'BOMB!') {
    spawnNextTile();
  }
}

function startGame() {
  const cfg = MODES[currentMode];

  isPlaying = true;
  score = 0;
  streak = 0;
  maxStreak = 0;
  totalTaps = 0;
  goodHits = 0;
  reactionTimes = [];
  timeLeft = cfg.duration ?? 0;

  startOverlay.classList.add('hidden');
  gameoverOverlay.classList.add('hidden');
  clearActiveTile();
  updateHUD();

  clearInterval(countdownInterval);
  if (cfg.duration !== null) {
    let lastTick = performance.now();
    countdownInterval = setInterval(() => {
      const now = performance.now();
      timeLeft -= (now - lastTick) / 1000;
      lastTick = now;

      if (timeLeft <= 0) {
        timeLeft = 0;
        updateHUD();
        endGame();
      } else {
        timerEl.textContent = `${timeLeft.toFixed(1)}s`;
      }
    }, 100);
  }

  spawnNextTile();
}

function endGame() {
  isPlaying = false;
  clearInterval(countdownInterval);
  clearTimeout(tileTimeout);
  clearActiveTile();

  gridEl.classList.remove('fever');
  comboCardEl.classList.remove('fever');

  const isNewBest = saveHighScore(currentMode, score);
  highScoreEl.textContent = highScores[currentMode];

  const avgReaction = reactionTimes.length
    ? Math.round(reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length)
    : 0;
  const accuracy = totalTaps > 0 ? Math.round((goodHits / totalTaps) * 100) : 0;

  newBestBadge.classList.toggle('hidden', !isNewBest);
  gameoverModeEl.textContent = MODES[currentMode].label;
  finalScoreEl.textContent = score;
  statReactionEl.textContent = `${avgReaction} ms`;
  statAccuracyEl.textContent = `${accuracy}%`;
  statComboEl.textContent = `${maxStreak}`;

  gameoverOverlay.classList.remove('hidden');
}

modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    if (isPlaying) return;
    currentMode = btn.dataset.mode;
    modeButtons.forEach((b) => b.classList.toggle('active', b === btn));

    const cfg = MODES[currentMode];
    highScoreEl.textContent = highScores[currentMode];
    timerEl.textContent = cfg.duration ? `${cfg.duration}s` : '∞';
  });
});

soundToggleBtn.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundToggleBtn.textContent = soundEnabled ? '🔊' : '🔇';
});

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);
changeModeBtn.addEventListener('click', () => {
  gameoverOverlay.classList.add('hidden');
  startOverlay.classList.remove('hidden');
});

buildGrid();
updateHUD();
