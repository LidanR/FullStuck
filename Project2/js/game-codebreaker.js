// Game 2: Code Breaker (4 unique digits, Wordle-style feedback)

const CODE_LENGTH = 4;
const MAX_ATTEMPTS = 6;

const boardEl = document.getElementById('cb-board');
const keypadEl = document.getElementById('cb-keypad');
const messageEl = document.getElementById('cb-message');
const turnLabelEl = document.getElementById('cb-turn-label');
const timerLabelEl = document.getElementById('cb-timer-label');
const bestLabelEl = document.getElementById('cb-best-label');
const deleteBtn = document.getElementById('key-delete');
const submitBtn = document.getElementById('key-submit');
const hintBtn = document.getElementById('hint-btn');
const newGameBtn = document.getElementById('new-game-btn');

let currentUser = null;
let timerId = null;

// Current game state
const game = {
  secret: [],
  currentGuess: [],
  currentRow: 0,
  elapsedSeconds: 0,
  hintUsed: false,
  finished: false,
  keyStates: {}
};

// Generate 4 unique digits from 0 to 9
function generateSecretCode() {
  const code = [];
  while (code.length < CODE_LENGTH) {
    const digit = Math.floor(Math.random() * 10);
    if (code.indexOf(digit) === -1) {
      code.push(digit);
    }
  }
  return code;
}

// Compare guess to secret: exact (green), present (orange), absent (gray)
function evaluateGuess(secret, guess) {
  const results = [];
  for (let i = 0; i < CODE_LENGTH; i++) {
    if (guess[i] === secret[i]) {
      results.push('exact');
    } else if (secret.indexOf(guess[i]) !== -1) {
      results.push('present');
    } else {
      results.push('absent');
    }
  }
  return results;
}

function setMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = 'alert alert-' + type;
}

function updateMetrics() {
  turnLabelEl.innerHTML = `<strong>ניסיון:</strong> ${game.currentRow} / ${MAX_ATTEMPTS}`;
  timerLabelEl.innerHTML = `<strong>זמן:</strong> ${game.elapsedSeconds} שנ׳`;
  bestLabelEl.innerHTML = `<strong>שיא אישי:</strong> ${currentUser.bestScores.codebreaker || 0}`;
}

// Build the 6x4 game board
function buildBoard() {
  boardEl.innerHTML = '';
  for (let r = 0; r < MAX_ATTEMPTS; r++) {
    const row = document.createElement('div');
    row.className = r === 0 ? 'board-row active-row' : 'board-row';
    row.id = 'row-' + r;

    for (let c = 0; c < CODE_LENGTH; c++) {
      const tile = document.createElement('div');
      tile.className = 'tile';
      tile.id = `tile-${r}-${c}`;
      row.appendChild(tile);
    }
    boardEl.appendChild(row);
  }
}

// Build the number keypad (1-9 then 0)
function buildKeypad() {
  keypadEl.innerHTML = '';
  const digitsOrder = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0];

  digitsOrder.forEach((digit) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = digit === 0 ? 'key-btn key-zero' : 'key-btn';
    btn.id = 'key-' + digit;
    btn.textContent = digit;

    btn.addEventListener('click', () => {
      addDigit(digit);
    });

    keypadEl.appendChild(btn);
  });
}

// Render digits typed into the active row
function renderActiveRow() {
  for (let c = 0; c < CODE_LENGTH; c++) {
    const tile = document.getElementById(`tile-${game.currentRow}-${c}`);
    if (c < game.currentGuess.length) {
      tile.textContent = game.currentGuess[c];
      tile.classList.add('filled');
    } else {
      tile.textContent = '';
      tile.classList.remove('filled');
    }
  }
  submitBtn.disabled = game.finished || game.currentGuess.length !== CODE_LENGTH;
}

// Add a digit to the current guess (no duplicate digits per guess)
function addDigit(digit) {
  if (game.finished || game.currentGuess.length >= CODE_LENGTH) {
    return;
  }

  if (game.currentGuess.indexOf(digit) !== -1) {
    setMessage('בקוד אין ספרות כפולות — בחרו ספרה אחרת.', 'warning');
    return;
  }

  game.currentGuess.push(digit);
  renderActiveRow();
}

function deleteDigit() {
  if (game.finished || game.currentGuess.length === 0) {
    return;
  }
  game.currentGuess.pop();
  renderActiveRow();
}

// Update keypad color (exact overrides present, present overrides absent)
function updateKeyColor(digit, newState) {
  const rank = { absent: 1, present: 2, exact: 3 };
  const current = game.keyStates[digit];

  if (!current || rank[newState] > rank[current]) {
    game.keyStates[digit] = newState;
    const keyBtn = document.getElementById('key-' + digit);
    if (keyBtn) {
      keyBtn.classList.remove('state-absent', 'state-present', 'state-exact');
      keyBtn.classList.add('state-' + newState);
    }
  }
}

// End game and save score to localStorage
function finishGame(won) {
  game.finished = true;
  clearInterval(timerId);
  submitBtn.disabled = true;
  hintBtn.disabled = true;

  const secretText = `${game.secret[0]} ${game.secret[1]} ${game.secret[2]} ${game.secret[3]}`;
  let score = 0;
  let outcome = 'לא פוצח';

  if (won) {
    const baseScore = (MAX_ATTEMPTS - game.currentRow + 1) * 40;
    const penalty = game.hintUsed ? 30 : 0;
    score = Math.max(40, baseScore - penalty);
    outcome = `פוצח ב-${game.currentRow} ניסיונות`;
    setMessage(
      `כל הכבוד! פיצחתם את הקוד (${secretText}) ב-${game.currentRow} ניסיונות וצברתם ${score} נקודות.`,
      'success'
    );
  } else {
    setMessage(`נגמרו הניסיונות. הקוד הסודי היה: ${secretText}`, 'error');
  }

  saveGameResult(currentUser.username, 'codebreaker', 'מפצח הקוד', 'רגיל', score, outcome);
  currentUser = findUserByUsername(currentUser.username);
  updateMetrics();
}

// Evaluate submitted row and color tiles and keypad buttons
function submitGuess() {
  if (game.finished || game.currentGuess.length !== CODE_LENGTH) {
    return;
  }

  const guess = game.currentGuess.slice();
  const states = evaluateGuess(game.secret, guess);
  let exactCount = 0;

  for (let c = 0; c < CODE_LENGTH; c++) {
    const tile = document.getElementById(`tile-${game.currentRow}-${c}`);
    tile.classList.remove('filled');
    tile.classList.add('state-' + states[c]);
    updateKeyColor(guess[c], states[c]);
    if (states[c] === 'exact') {
      exactCount += 1;
    }
  }

  const oldRow = document.getElementById('row-' + game.currentRow);
  oldRow.classList.remove('active-row');

  game.currentRow += 1;
  game.currentGuess = [];
  updateMetrics();

  if (exactCount === CODE_LENGTH) {
    finishGame(true);
    return;
  }

  if (game.currentRow >= MAX_ATTEMPTS) {
    finishGame(false);
    return;
  }

  const nextRow = document.getElementById('row-' + game.currentRow);
  nextRow.classList.add('active-row');
  submitBtn.disabled = true;

  const left = MAX_ATTEMPTS - game.currentRow;
  setMessage(`נותרו ${left} ניסיונות. המשיכו לפי הצבעים במשבצות ובלוח המספרים.`, 'warning');
}

// One-time hint that reveals one digit and its position
function useHint() {
  if (game.finished || game.hintUsed) {
    return;
  }
  game.hintUsed = true;
  hintBtn.disabled = true;

  const pos = Math.floor(Math.random() * CODE_LENGTH);
  const digit = game.secret[pos];
  updateKeyColor(digit, 'present');

  setMessage(
    `רמז (-30 נק׳): הספרה במקום ה-${pos + 1} (משמאל לימין) היא ${digit}.`,
    'warning'
  );
}

function startNewGame() {
  clearInterval(timerId);

  game.secret = generateSecretCode();
  game.currentGuess = [];
  game.currentRow = 0;
  game.elapsedSeconds = 0;
  game.hintUsed = false;
  game.finished = false;
  game.keyStates = {};

  hintBtn.disabled = false;
  submitBtn.disabled = true;

  buildBoard();
  buildKeypad();
  updateMetrics();
  setMessage('הקלידו 4 ספרות שונות מהמקלדת או בחרו בלוח המספרים.', 'warning');

  timerId = setInterval(() => {
    game.elapsedSeconds += 1;
    timerLabelEl.innerHTML = `<strong>זמן:</strong> ${game.elapsedSeconds} שנ׳`;
  }, 1000);
}

// Support direct keyboard input
function handleKeyDown(e) {
  if (game.finished) {
    return;
  }

  if (e.key >= '0' && e.key <= '9') {
    addDigit(Number(e.key));
  } else if (e.key === 'Backspace') {
    deleteDigit();
  } else if (e.key === 'Enter') {
    submitGuess();
  }
}

function initCodeBreakerPage() {
  currentUser = initProtectedPage('../index.html');
  if (!currentUser) {
    return;
  }

  deleteBtn.addEventListener('click', deleteDigit);
  submitBtn.addEventListener('click', submitGuess);
  hintBtn.addEventListener('click', useHint);
  newGameBtn.addEventListener('click', startNewGame);
  document.addEventListener('keydown', handleKeyDown);

  startNewGame();
}

initCodeBreakerPage();
