// hub page logic: user profile, games list, leaderboard and activity log

const GAMES_CATALOG = [
  {
    id: 'catcher',
    title: 'תופס הכוכבים',
    category: 'תנועה ואנימציה',
    description: 'הזיזו את החללית, תפסו כוכבים נופלים והתחמקו ממטאורים בשלוש רמות קושי.',
    image: '../img/game-catcher.svg',
    url: 'game-catcher.html',
    available: true
  },
  {
    id: 'codebreaker',
    title: 'מפצח הקוד',
    category: 'חשיבה ולוגיקה',
    description: 'גלו קוד סודי בן 4 ספרות שונות בתוך 6 ניסיונות. כל ספרה נצבעת בירוק, כתום או אפור לפי מיקומה.',
    image: '../img/game-codebreaker.svg',
    url: 'game-codebreaker.html',
    available: true
  },
  {
    id: 'memory',
    title: 'זיכרון צבעים',
    category: 'זיכרון ומהירות',
    description: 'עקבו אחר רצף האורות המשתנה וחזרו עליו בדיוק מרבי ככל שהשלבים מתקדמים.',
    image: '../img/logo.svg',
    url: '#',
    available: false
  },
  {
    id: 'trivia',
    title: 'חידון טריוויה יומי',
    category: 'ידע כללי',
    description: 'ענו על 10 שאלות בזמן מוגבל וצברו בונוס על רצף תשובות נכונות.',
    image: '../img/logo.svg',
    url: '#',
    available: false
  }
];

let currentUser = null;
let activeFilter = 'all';

// return list of badges based on user stats
function getUserBadges(user) {
  const badges = ['חבר רשום'];
  if (user.gamesPlayed >= 1) {
    badges.push('משחק ראשון');
  }
  if (user.totalScore >= 250) {
    badges.push('צובר ניקוד');
  }
  if (user.bestScores.catcher >= 150) {
    badges.push('אלוף הכוכבים');
  }
  if (user.bestScores.codebreaker >= 150) {
    badges.push('מפצח קודים');
  }
  return badges;
}

// show logged-in user details, avatar, stats, and achievement chips
function renderProfile(user) {
  const avatarEl = document.getElementById('profile-avatar');
  avatarEl.textContent = getInitials(user.fullName);
  avatarEl.style.backgroundColor = user.avatarColor || '#0f5c5c';

  document.getElementById('profile-greeting').textContent = `שלום, ${user.fullName}`;
  document.getElementById('profile-meta').textContent =
    `שם משתמש: ${user.username} | כניסה אחרונה: ${formatDateTime(user.lastLogin)}`;
  document.getElementById('stat-total-score').textContent = user.totalScore;
  document.getElementById('stat-games-played').textContent = user.gamesPlayed;
  document.getElementById('stat-logins').textContent = user.loginCount;

  const badgesContainer = document.getElementById('profile-badges');
  badgesContainer.innerHTML = '';
  getUserBadges(user).forEach((label) => {
    const chip = document.createElement('span');
    chip.className = 'achievement-chip';
    chip.textContent = label;
    badgesContainer.appendChild(chip);
  });
}

// create game cards in the dom (active links and disabled dev cards)
function renderGamesGrid() {
  const grid = document.getElementById('games-grid');
  grid.innerHTML = '';

  GAMES_CATALOG.forEach((game) => {
    const card = document.createElement('article');
    card.className = game.available ? 'card game-card' : 'card game-card game-card-dev';

    const img = document.createElement('img');
    img.src = game.image;
    img.alt = game.title;
    img.className = game.available ? 'game-thumb' : 'game-thumb game-thumb-dev';

    const body = document.createElement('div');
    body.className = 'game-body';

    const top = document.createElement('div');
    top.className = 'game-top';

    const title = document.createElement('h3');
    title.textContent = game.title;

    const categoryTag = document.createElement('span');
    categoryTag.className = game.available ? 'tag' : 'tag tag-dev';
    categoryTag.textContent = game.available ? game.category : 'עדיין בפיתוח';

    top.appendChild(title);
    top.appendChild(categoryTag);

    const desc = document.createElement('p');
    desc.textContent = game.description;

    body.appendChild(top);
    body.appendChild(desc);

    if (game.available) {
      const playLink = document.createElement('a');
      playLink.href = game.url;
      playLink.className = 'btn btn-primary';
      playLink.textContent = 'כניסה למשחק';
      body.appendChild(playLink);
    } else {
      const devBtn = document.createElement('button');
      devBtn.type = 'button';
      devBtn.className = 'btn btn-secondary';
      devBtn.disabled = true;
      devBtn.textContent = 'עדיין בפיתוח';
      body.appendChild(devBtn);
    }

    card.appendChild(img);
    card.appendChild(body);
    grid.appendChild(card);
  });
}

// sort copy of users array from highest score to lowest
function sortUsersByScore(users) {
  const list = users.slice();
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      if (list[j].totalScore > list[i].totalScore) {
        const temp = list[i];
        list[i] = list[j];
        list[j] = temp;
      }
    }
  }
  return list;
}

// fill the leaderboard table and highlight current user
function renderLeaderboard() {
  const tbody = document.getElementById('leaderboard-body');
  tbody.innerHTML = '';

  const sorted = sortUsersByScore(getUsers());
  sorted.forEach((user, index) => {
    const tr = document.createElement('tr');
    if (user.username === currentUser.username) {
      tr.className = 'current-user-row';
    }

    tr.innerHTML =
      `<td>${index + 1}</td>` +
      `<td>${user.fullName} (${user.username})</td>` +
      `<td>${user.gamesPlayed}</td>` +
      `<td><strong>${user.totalScore}</strong></td>`;
    tbody.appendChild(tr);
  });
}

// filter and render the latest 10 activities in the table
function renderActivities() {
  const tbody = document.getElementById('activities-body');
  tbody.innerHTML = '';

  const filtered = getActivities().filter((item) => {
    if (activeFilter === 'all') {
      return true;
    }
    if (activeFilter === 'mine') {
      return item.username === currentUser.username;
    }
    return item.gameName === activeFilter;
  });

  const visible = filtered.slice(0, 10);
  if (visible.length === 0) {
    const emptyRow = document.createElement('tr');
    emptyRow.innerHTML = '<td colspan="5">אין פעילויות להצגה בסינון זה.</td>';
    tbody.appendChild(emptyRow);
    return;
  }

  visible.forEach((act) => {
    const tr = document.createElement('tr');
    if (act.username === currentUser.username) {
      tr.className = 'current-user-row';
    }

    tr.innerHTML =
      `<td>${act.username}</td>` +
      `<td>${act.gameName} (${act.difficulty})</td>` +
      `<td>${act.outcome}</td>` +
      `<td><strong>${act.score}</strong></td>` +
      `<td>${formatDateTime(act.timestamp)}</td>`;
    tbody.appendChild(tr);
  });
}

// bind filter buttons and switch active state on click
function initFilterButtons() {
  const buttons = document.querySelectorAll('.filter-btn');
  buttons.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      buttons.forEach((b) => b.classList.remove('active'));
      e.target.classList.add('active');
      activeFilter = e.target.getAttribute('data-filter');
      renderActivities();
    });
  });
}

// verify session and load all hub sections
function initHubPage() {
  currentUser = initProtectedPage('../index.html');
  if (!currentUser) {
    return;
  }

  renderProfile(currentUser);
  renderGamesGrid();
  renderLeaderboard();
  renderActivities();
  initFilterButtons();
}

initHubPage();