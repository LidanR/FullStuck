// login page logic: credential check and temporary lockout

const loginForm = document.getElementById('login-form');
const usernameInput = document.getElementById('login-username');
const passwordInput = document.getElementById('login-password');
const loginAlert = document.getElementById('login-alert');
const loginBtn = document.getElementById('login-submit');

let lockoutTimerId = null;

// update alert banner message and style
function showLoginAlert(message, type) {
  loginAlert.textContent = message;
  loginAlert.className = 'alert alert-' + type;
}

// disable submit button and tick seconds left while locked out
function startLockoutCountdown(username) {
  if (lockoutTimerId) {
    clearInterval(lockoutTimerId);
  }

  function tick() {
    const record = getLockoutRecord(username);
    const remainingMs = record.lockedUntil - Date.now();

    if (remainingMs <= 0) {
      clearInterval(lockoutTimerId);
      lockoutTimerId = null;
      loginBtn.disabled = false;
      showLoginAlert('החסימה הסתיימה. ניתן לנסות שוב.', 'success');
      return;
    }

    const secondsLeft = Math.ceil(remainingMs / 1000);
    loginBtn.disabled = true;
    showLoginAlert(
      `יותר מדי ניסיונות שגויים עבור "${username}". חסימה ל-${secondsLeft} שניות.`,
      'error'
    );
  }

  tick();
  lockoutTimerId = setInterval(tick, 1000);
}

// validate credentials, handle failed attempts, or start session
function handleLoginSubmit(e) {
  e.preventDefault();

  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (!username || !password) {
    showLoginAlert('יש להזין שם משתמש וסיסמה.', 'error');
    return;
  }

  const lockInfo = getLockoutRecord(username);
  if (lockInfo.lockedUntil && Date.now() < lockInfo.lockedUntil) {
    startLockoutCountdown(username);
    return;
  }

  const user = findUserByUsername(username);
  if (!user || user.password !== password) {
    const updated = recordFailedAttempt(username);
    const left = MAX_FAILED_ATTEMPTS - updated.attempts;

    if (left <= 0) {
      startLockoutCountdown(username);
    } else {
      showLoginAlert(`פרטים שגויים. נותרו ${left} ניסיונות לפני חסימה.`, 'error');
    }
    return;
  }

  resetFailedAttempts(username);
  recordUserLogin(user.username);
  createSession(user.username);
  window.location.href = 'html/hub.html';
}

// redirect if already logged in, show expired notice, and bind form
function initLoginPage() {
  if (getActiveSession()) {
    window.location.href = 'html/hub.html';
    return;
  }

  if (window.location.search.indexOf('reason=expired') !== -1) {
    showLoginAlert('תוקף החיבור פג. יש להתחבר מחדש.', 'warning');
  }

  loginForm.addEventListener('submit', handleLoginSubmit);
}

initLoginPage();