// star catcher game - dom movement and collision loop

// settings per difficulty level
const DIFFICULTY_CONFIG = {
  easy: { label: 'קל', duration: 30, spawnMs: 900, speed: 2.3, meteorChance: 0.22 },
  medium: { label: 'בינוני', duration: 35, spawnMs: 650, speed: 3.5, meteorChance: 0.32 },
  hard: { label: 'קשה', duration: 40, spawnMs: 480, speed: 4.7, meteorChance: 0.42 }
};

// cached dom elements
const arena = document.getElementById('arena');
const playerShip = document.getElementById('player-ship');
const overlay = document.getElementById('arena-overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlayText = document.getElementById('overlay-text');
const overlayBtn = document.getElementById('overlay-btn');
const startBtn = document.getElementById('start-btn');

const hudScore = document.getElementById('hud-score');
const hudLives = document.getElementById('hud-lives');
const hudTime = document.getElementById('hud-time');
const hudBest = document.getElementById('hud-best');

// game state and movement flags
let currentUser = null;
let selectedLevel = 'easy';
let isRunning = false;
let score = 0;
let lives = 3;
let timeLeft = 30;
let playerX = 280;
const playerSpeed = 6.5;

let fallingItems = [];
const keysPressed = { left: false, right: false };

let spawnTimerId = null;
let countdownTimerId = null;

// refresh score, lives, timer, and best score on screen
function updateHud() {
  hudScore.textContent = score;
  hudLives.textContent = lives;
  hudTime.textContent = timeLeft + ' שנ׳';
  hudBest.textContent = currentUser ? (currentUser.bestScores.catcher || 0) : 0;
}

// temporary +points or -1 life text at hit position
function showFloatingText(x, y, text, isGood) {
  const pop = document.createElement('span');
  pop.className = 'score-popup ' + (isGood ? 'popup-good' : 'popup-bad');
  pop.textContent = text;
  pop.style.left = x + 'px';
  pop.style.top = y + 'px';
  arena.appendChild(pop);

  setTimeout(() => {
    pop.remove();
  }, 700);
}

// create a random star or meteor div at the top of the arena
function spawnItem() {
  if (!isRunning) {
    return;
  }

  // pick item type using random roll
  const cfg = DIFFICULTY_CONFIG[selectedLevel];
  const roll = Math.random();
  let type = 'star';
  let symbol = '★';
  let cssClass = 'item-star';
  let points = 10;

  if (roll < cfg.meteorChance) {
    type = 'meteor';
    symbol = '●';
    cssClass = 'item-meteor';
    points = 0;
  } else if (roll > 0.84) {
    type = 'gold';
    symbol = '✦';
    cssClass = 'item-gold';
    points = 25;
  }

  // append new element to dom and track coordinates in array
  const el = document.createElement('div');
  el.className = 'falling-item ' + cssClass;
  el.textContent = symbol;

  const maxX = arena.clientWidth - 40;
  const startX = Math.floor(Math.random() * maxX);
  el.style.left = startX + 'px';
  el.style.top = '-36px';
  arena.appendChild(el);

  fallingItems.push({
    el: el,
    x: startX,
    y: -36,
    speed: cfg.speed + Math.random() * 1.2,
    type: type,
    points: points
  });
}

// remove all active item divs and reset array
function clearFallingItems() {
  fallingItems.forEach((item) => item.el.remove());
  fallingItems = [];
}

// check rectangle overlap between 34x34 item and ship
function isColliding(item) {
  const shipTop = arena.clientHeight - 42;
  const shipBottom = arena.clientHeight - 18;
  const shipLeft = playerX;
  const shipRight = playerX + playerShip.offsetWidth;

  return (
    item.x + 34 > shipLeft &&
    item.x < shipRight &&
    item.y + 34 > shipTop &&
    item.y < shipBottom
  );
}

// main loop running every frame (~60fps) via requestAnimationFrame
function gameLoop() {
  if (!isRunning) {
    return;
  }

  // move ship smoothly based on held key flags, clamped to arena edges
  const maxShipX = arena.clientWidth - playerShip.offsetWidth;
  if (keysPressed.left) {
    playerX = Math.max(0, playerX - playerSpeed);
  }
  if (keysPressed.right) {
    playerX = Math.min(maxShipX, playerX + playerSpeed);
  }
  playerShip.style.left = playerX + 'px';

  const remainingItems = [];

  // move items down, handle hits, and delete items that pass the bottom
  for (let i = 0; i < fallingItems.length; i++) {
    const item = fallingItems[i];
    item.y += item.speed;
    item.el.style.top = item.y + 'px';

    if (isColliding(item)) {
      if (item.type === 'meteor') {
        lives -= 1;
        showFloatingText(item.x, item.y, '-1 חיים', false);
        playerShip.classList.add('hit-flash');
        setTimeout(() => playerShip.classList.remove('hit-flash'), 200);
      } else {
        score += item.points;
        showFloatingText(item.x, item.y, '+' + item.points, true);
      }

      item.el.remove();
      updateHud();

      if (lives <= 0) {
        endGame('נגמרו החיים!');
        return;
      }
    } else if (item.y > arena.clientHeight) {
      item.el.remove();
    } else {
      remainingItems.push(item);
    }
  }

  fallingItems = remainingItems;
  requestAnimationFrame(gameLoop);
}

// stop intervals, save result to storage, and show end overlay
function endGame(reasonText) {
  isRunning = false;
  clearInterval(spawnTimerId);
  clearInterval(countdownTimerId);
  clearFallingItems();

  const cfg = DIFFICULTY_CONFIG[selectedLevel];
  const outcome = lives > 0 ? 'הושלם' : 'פגיעת מטאורים';

  saveGameResult(currentUser.username, 'catcher', 'תופס הכוכבים', cfg.label, score, outcome);
  currentUser = findUserByUsername(currentUser.username);
  updateHud();

  overlayTitle.textContent = 'המשחק הסתיים';
  overlayText.textContent = `${reasonText} רמת קושי: ${cfg.label} | ניקוד סופי: ${score}.`;
  overlayBtn.textContent = 'שחק שוב';
  overlay.classList.remove('hidden');
}

// reset state, center ship, and start spawn + countdown timers
function startGame() {
  clearInterval(spawnTimerId);
  clearInterval(countdownTimerId);
  clearFallingItems();

  const cfg = DIFFICULTY_CONFIG[selectedLevel];
  score = 0;
  lives = 3;
  timeLeft = cfg.duration;
  playerX = Math.floor((arena.clientWidth - playerShip.offsetWidth) / 2);
  playerShip.style.left = playerX + 'px';

  isRunning = true;
  overlay.classList.add('hidden');
  updateHud();

  spawnTimerId = setInterval(spawnItem, cfg.spawnMs);
  countdownTimerId = setInterval(() => {
    timeLeft -= 1;
    updateHud();
    if (timeLeft <= 0) {
      endGame('הזמן נגמר!');
    }
  }, 1000);

  requestAnimationFrame(gameLoop);
}

// bind difficulty buttons, keyboard flags, and on-screen controls
function setupControls() {
  const diffButtons = document.querySelectorAll('.diff-btn');
  diffButtons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      if (isRunning) {
        return;
      }
      diffButtons.forEach((b) => b.classList.remove('active'));
      e.target.classList.add('active');
      selectedLevel = e.target.getAttribute('data-level');
      timeLeft = DIFFICULTY_CONFIG[selectedLevel].duration;
      updateHud();
    });
  });

  startBtn.addEventListener('click', startGame);
  overlayBtn.addEventListener('click', startGame);

  document.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      keysPressed.left = true;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      keysPressed.right = true;
    }
  });

  document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      keysPressed.left = false;
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      keysPressed.right = false;
    }
  });

  const btnLeft = document.getElementById('btn-left');
  const btnRight = document.getElementById('btn-right');

  btnLeft.addEventListener('mousedown', () => { keysPressed.left = true; });
  btnLeft.addEventListener('mouseup', () => { keysPressed.left = false; });
  btnLeft.addEventListener('mouseleave', () => { keysPressed.left = false; });

  btnRight.addEventListener('mousedown', () => { keysPressed.right = true; });
  btnRight.addEventListener('mouseup', () => { keysPressed.right = false; });
  btnRight.addEventListener('mouseleave', () => { keysPressed.right = false; });
}

// verify logged-in user and initialize controls
function initCatcherPage() {
  currentUser = initProtectedPage('../index.html');
  if (!currentUser) {
    return;
  }
  updateHud();
  setupControls();
}

initCatcherPage();