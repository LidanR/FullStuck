// user and activity data storage using localstorage

const STORAGE_KEYS = {
  USERS: 'site_users',
  ACTIVITIES: 'site_activities',
  SESSION: 'site_session',
  LOCKS: 'site_locks'
};

const AVATAR_COLORS = ['#0f5c5c', '#d96b27', '#2e8b57', '#1d6f8a', '#6c5ce7'];

// build a new user object with default stats
function createUser(username, fullName, email, password, birthDate) {
  const colorIndex = username.length % AVATAR_COLORS.length;
  return {
    username: username,
    fullName: fullName,
    email: email,
    password: password,
    birthDate: birthDate || '',
    avatarColor: AVATAR_COLORS[colorIndex],
    createdAt: Date.now(),
    lastLogin: null,
    loginCount: 0,
    totalScore: 0,
    gamesPlayed: 0,
    bestScores: {
      catcher: 0,
      codebreaker: 0
    }
  };
}

// build a single game activity log entry
function createActivity(username, gameName, difficulty, score, outcome) {
  return {
    id: 'act_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
    username: username,
    gameName: gameName,
    difficulty: difficulty,
    score: score,
    outcome: outcome,
    timestamp: Date.now()
  };
}

// parse json value from localstorage or return fallback
function readStorage(key, fallbackValue) {
  const raw = localStorage.getItem(key);
  if (!raw) {
    return fallbackValue;
  }
  return JSON.parse(raw);
}

// serialize data to json and save in localstorage
function writeStorage(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function getUsers() {
  return readStorage(STORAGE_KEYS.USERS, []);
}

function saveUsers(users) {
  writeStorage(STORAGE_KEYS.USERS, users);
}

// find a user by username (case-insensitive)
function findUserByUsername(username) {
  const users = getUsers();
  const target = username.trim().toLowerCase();
  const index = users.findIndex((user) => user.username.toLowerCase() === target);
  return index !== -1 ? users[index] : null;
}

// check if an email address is already registered
function isEmailTaken(email) {
  const users = getUsers();
  const target = email.trim().toLowerCase();
  return users.findIndex((user) => user.email.toLowerCase() === target) !== -1;
}

function registerNewUser(userObj) {
  const users = getUsers();
  users.push(userObj);
  saveUsers(users);
}

// increment login count and update last login timestamp
function recordUserLogin(username) {
  const users = getUsers();
  const index = users.findIndex(
    (u) => u.username.toLowerCase() === username.toLowerCase()
  );
  if (index !== -1) {
    users[index].loginCount += 1;
    users[index].lastLogin = Date.now();
    saveUsers(users);
  }
}

function getActivities() {
  return readStorage(STORAGE_KEYS.ACTIVITIES, []);
}

// save game score, update user totals and best score, and prepend activity
function saveGameResult(username, gameKey, gameName, difficulty, score, outcome) {
  const users = getUsers();
  const index = users.findIndex(
    (u) => u.username.toLowerCase() === username.toLowerCase()
  );

  if (index !== -1) {
    const user = users[index];
    user.gamesPlayed += 1;
    user.totalScore += score;
    if (score > (user.bestScores[gameKey] || 0)) {
      user.bestScores[gameKey] = score;
    }
    saveUsers(users);
  }

  const activities = getActivities();
  const record = createActivity(username, gameName, difficulty, score, outcome);
  activities.unshift(record);
  writeStorage(STORAGE_KEYS.ACTIVITIES, activities);
}

// return first character of full name for avatar circle
function getInitials(fullName) {
  const cleaned = fullName.trim();
  return cleaned.length > 0 ? cleaned[0].toUpperCase() : '?';
}

// format timestamp as dd/mm/yyyy hh:mm
function formatDateTime(timestamp) {
  if (!timestamp) {
    return 'טרם התחבר';
  }
  const d = new Date(timestamp);
  const pad = (n) => (n < 10 ? '0' + n : '' + n);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// seed sample users and activities on first load
function initDemoData() {
  if (getUsers().length > 0) {
    return;
  }

  const user1 = createUser('player1', 'נועה כהן', 'noa@example.com', 'Pass123', '2001-04-12');
  user1.loginCount = 5;
  user1.lastLogin = Date.now() - 3600000;
  user1.totalScore = 490;
  user1.gamesPlayed = 3;
  user1.bestScores = { catcher: 210, codebreaker: 160 };

  const user2 = createUser('dan_levy', 'דן לוי', 'dan@example.com', 'Dan2026', '2000-09-20');
  user2.loginCount = 3;
  user2.lastLogin = Date.now() - 7200000;
  user2.totalScore = 310;
  user2.gamesPlayed = 2;
  user2.bestScores = { catcher: 150, codebreaker: 160 };

  const user3 = createUser('maya_k', 'מאיה כץ', 'maya@example.com', 'Maya99', '2002-01-08');
  user3.loginCount = 4;
  user3.lastLogin = Date.now() - 10800000;
  user3.totalScore = 385;
  user3.gamesPlayed = 2;
  user3.bestScores = { catcher: 185, codebreaker: 200 };

  saveUsers([user1, user2, user3]);

  const sampleActivities = [
    createActivity('player1', 'תופס הכוכבים', 'בינוני', 210, 'הושלם'),
    createActivity('maya_k', 'מפצח הקוד', 'רגיל', 200, 'פוצח ב-4 ניסיונות'),
    createActivity('dan_levy', 'תופס הכוכבים', 'קל', 150, 'הושלם'),
    createActivity('player1', 'מפצח הקוד', 'רגיל', 160, 'פוצח ב-6 ניסיונות')
  ];

  for (let i = 0; i < sampleActivities.length; i++) {
    sampleActivities[i].timestamp = Date.now() - (i + 1) * 1800000;
  }
  writeStorage(STORAGE_KEYS.ACTIVITIES, sampleActivities);
}

initDemoData();