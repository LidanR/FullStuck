// code breaker game - 4 unique digits, wordle-style feedback

const CODE_LENGTH = 4;
const MAX_ATTEMPTS = 6;

// cached dom elements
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

// round state
const game = {
  secret: [],
  currentGuess: [],
  currentRow: 0,
  elapsedSeconds: 0,
  hintUsed: false,
  finished: false,
  keyStates: {}
};

// generate 4 unique digits (0-9)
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

// compare guess to secret: exact (green), present (orange), absent (gray)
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

// update alert banner text and style
function setMessage(text, type) {
  messageEl.textContent = text;
  messageEl.className = 'alert alert-' + type;
}

// refresh turn counter, timer, and best score on screen
function updateMetrics() {
  turnLabelEl.innerHTML = `<strong>ניסיון:</strong> ${game.currentRow} / ${MAX_ATTEMPTS}`;
  timerLabelEl.innerHTML = `<strong>זמן:</strong> ${game.elapsedSeconds} שנ׳`;
  bestLabelEl.innerHTML = `<strong>שיא אישי:</strong> ${currentUser.bestScores.codebreaker || 0}`;
}

// build 6x4 board grid in dom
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

// build 0-9 keypad buttons and bind click handlers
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

// sync current guess digits into active row tiles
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

// append digit to current guess (blocks duplicates)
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

// remove last entered digit
function deleteDigit() {
  if (game.finished || game.currentGuess.length === 0) {
    return;
  }
  game.currentGuess.pop();
  renderActiveRow();
}

// update keypad button color without downgrading higher-priority states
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

// stop timer, compute score, and save result to storage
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

// evaluate active row, color tiles/keys, and check win or loss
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

// reveal one random digit and its position once per round (-30 pts)
function useHint() {
  if (game.finished || game.hintUsed) {
    return;
  }
  game.hintUsed = true;
  hintBtn.disabled = true;

  const pos = Math.floor(Math.random() * CODE_LENGTH);
  const digit = game.secret[pos];
  updateKeyColor(digit, 'exact');

  setMessage(
    `רמז (-30 נק׳): הספרה במקום ה-${pos + 1} (משמאל לימין) היא ${digit}.`,
    'warning'
  );
}

// reset round state, rebuild ui, and start seconds timer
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

// map physical keyboard keys (0-9, backspace, enter) to actions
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

// verify logged-in user, bind controls, and launch first round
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