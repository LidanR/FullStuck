// Session management with expiration and failed-login lockout

const SESSION_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILED_ATTEMPTS = 3;
const LOCKOUT_DURATION_MS = 60 * 1000; // 60 seconds

// Create an active session with expiration timestamp
function createSession(username) {
  const now = Date.now();
  const session = {
    username: username,
    loginTime: now,
    expiresAt: now + SESSION_DURATION_MS
  };
  writeStorage(STORAGE_KEYS.SESSION, session);
  return session;
}

// Return active session if valid, or clear it if expired
function getActiveSession() {
  const session = readStorage(STORAGE_KEYS.SESSION, null);
  if (!session) {
    return null;
  }

  if (Date.now() > session.expiresAt) {
    clearSession();
    return null;
  }

  return session;
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}

function formatRemainingTime(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const minText = minutes < 10 ? '0' + minutes : '' + minutes;
  const secText = seconds < 10 ? '0' + seconds : '' + seconds;
  return `${minText}:${secText}`;
}

// Protect internal pages and update session timer in navbar
function initProtectedPage(loginUrl) {
  const session = getActiveSession();
  if (!session) {
    window.location.href = loginUrl + '?reason=expired';
    return null;
  }

  const user = findUserByUsername(session.username);
  if (!user) {
    clearSession();
    window.location.href = loginUrl;
    return null;
  }

  const navUserEl = document.getElementById('nav-username');
  const navTimerEl = document.getElementById('nav-session-timer');
  const logoutBtn = document.getElementById('logout-btn');

  if (navUserEl) {
    navUserEl.textContent = user.fullName;
  }

  function updateTimer() {
    const current = getActiveSession();
    if (!current) {
      window.location.href = loginUrl + '?reason=expired';
      return;
    }
    if (navTimerEl) {
      navTimerEl.textContent = `חיבור: ${formatRemainingTime(current.expiresAt - Date.now())}`;
    }
  }

  updateTimer();
  setInterval(updateTimer, 1000);

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      clearSession();
      window.location.href = loginUrl;
    });
  }

  return user;
}

// Get lockout record for a username
function getLockoutRecord(username) {
  const map = readStorage(STORAGE_KEYS.LOCKS, {});
  const key = username.trim().toLowerCase();
  const record = map[key];

  if (!record) {
    return { attempts: 0, lockedUntil: 0 };
  }

  if (record.lockedUntil && Date.now() >= record.lockedUntil) {
    delete map[key];
    writeStorage(STORAGE_KEYS.LOCKS, map);
    return { attempts: 0, lockedUntil: 0 };
  }

  return record;
}

// Record failed login attempt and lock account after 3 tries
function recordFailedAttempt(username) {
  const map = readStorage(STORAGE_KEYS.LOCKS, {});
  const key = username.trim().toLowerCase();
  const current = map[key] || { attempts: 0, lockedUntil: 0 };

  current.attempts += 1;
  if (current.attempts >= MAX_FAILED_ATTEMPTS) {
    current.lockedUntil = Date.now() + LOCKOUT_DURATION_MS;
  }

  map[key] = current;
  writeStorage(STORAGE_KEYS.LOCKS, map);
  return current;
}

function resetFailedAttempts(username) {
  const map = readStorage(STORAGE_KEYS.LOCKS, {});
  const key = username.trim().toLowerCase();
  if (map[key]) {
    delete map[key];
    writeStorage(STORAGE_KEYS.LOCKS, map);
  }
}
