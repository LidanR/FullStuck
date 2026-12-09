// manages user session (cookie + localStorage) and login lockouts

const SESSION_COOKIE_NAME = 'game_arena_session';
const SESSION_DURATION_MS = 15 * 60 * 1000; // 15 minutes
const MAX_FAILED_ATTEMPTS = 3;
const LOCKOUT_DURATION_MS = 60 * 1000; // 60 seconds

// save session in a cookie with expiration time
function setSessionCookie(sessionObj) {
  const expiresUtc = new Date(sessionObj.expiresAt).toUTCString();
  const encodedValue = encodeURIComponent(JSON.stringify(sessionObj));
  document.cookie = `${SESSION_COOKIE_NAME}=${encodedValue}; expires=${expiresUtc}; path=/; SameSite=Lax`;
}

// read session from cookie if it exists
function getSessionCookie() {
  const prefix = SESSION_COOKIE_NAME + '=';
  const parts = document.cookie.split(';');
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i].trim();
    if (part.indexOf(prefix) === 0) {
      try {
        return JSON.parse(decodeURIComponent(part.substring(prefix.length)));
      } catch (err) {
        return null;
      }
    }
  }
  return null;
}

// delete cookie by setting an old expiration date
function deleteSessionCookie() {
  document.cookie = `${SESSION_COOKIE_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
}

// create new session when user logs in
function createSession(username) {
  const now = Date.now();
  const session = {
    username: username,
    loginTime: now,
    expiresAt: now + SESSION_DURATION_MS
  };
  setSessionCookie(session);
  writeStorage(STORAGE_KEYS.SESSION, session);
  return session;
}

// return active session if not expired, otherwise clear it
function getActiveSession() {
  const session = getSessionCookie() || readStorage(STORAGE_KEYS.SESSION, null);
  if (!session) {
    return null;
  }

  if (Date.now() > session.expiresAt) {
    clearSession();
    return null;
  }

  return session;
}

// clear session from cookie and localStorage
function clearSession() {
  deleteSessionCookie();
  localStorage.removeItem(STORAGE_KEYS.SESSION);
}

// format milliseconds into MM:SS
function formatRemainingTime(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const minText = minutes < 10 ? '0' + minutes : '' + minutes;
  const secText = seconds < 10 ? '0' + seconds : '' + seconds;
  return `${minText}:${secText}`;
}

// verify user is logged in and update navbar timer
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

// get failed login info for a username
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

// add a failed attempt and lock user if needed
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

// reset failed attempts after successful login
function resetFailedAttempts(username) {
  const map = readStorage(STORAGE_KEYS.LOCKS, {});
  const key = username.trim().toLowerCase();
  if (map[key]) {
    delete map[key];
    writeStorage(STORAGE_KEYS.LOCKS, map);
  }
}