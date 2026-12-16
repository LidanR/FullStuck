// registration page logic: validation and user creation

const registerForm = document.getElementById('register-form');
const registerAlert = document.getElementById('register-alert');

// update alert banner message and style
function showRegisterAlert(message, type) {
  registerAlert.textContent = message;
  registerAlert.className = 'alert alert-' + type;
}

// validate form fields, save new user, and create session
function handleRegisterSubmit(e) {
  e.preventDefault();

  const fullName = cleanInput(document.getElementById('reg-fullname').value);
  const username = document.getElementById('reg-username').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const birthDate = document.getElementById('reg-birthdate').value;
  const password = document.getElementById('reg-password').value;
  const confirmPassword = document.getElementById('reg-confirm').value;

  if (!isValidFullName(fullName)) {
    showRegisterAlert('יש להזין שם מלא תקין (2 עד 40 אותיות).', 'error');
    return;
  }

  if (!isValidUsername(username)) {
    showRegisterAlert('שם משתמש חייב להכיל 3-16 תווים באנגלית, ספרות או קו תחתון.', 'error');
    return;
  }

  if (findUserByUsername(username)) {
    showRegisterAlert('שם המשתמש כבר תפוס.', 'error');
    return;
  }

  if (!isValidEmail(email)) {
    showRegisterAlert('כתובת האימייל אינה תקינה.', 'error');
    return;
  }

  if (isEmailTaken(email)) {
    showRegisterAlert('כבר קיים משתמש עם כתובת האימייל הזו.', 'error');
    return;
  }

  if (!birthDate) {
    showRegisterAlert('יש לבחור תאריך לידה.', 'error');
    return;
  }

  if (!isValidPassword(password)) {
    showRegisterAlert('הסיסמה חייבת להכיל לפחות 6 תווים, אות ומספר.', 'error');
    return;
  }

  if (password !== confirmPassword) {
    showRegisterAlert('הסיסמאות אינן תואמות.', 'error');
    return;
  }

  const newUser = createUser(username, fullName, email, password, birthDate);
  registerNewUser(newUser);
  recordUserLogin(newUser.username);
  createSession(newUser.username);

  showRegisterAlert('נרשמתם בהצלחה! עוברים לאתר...', 'success');
  setTimeout(() => {
    window.location.href = 'hub.html';
  }, 500);
}

// skip registration if session is already active
if (getActiveSession()) {
  window.location.href = 'hub.html';
} else {
  registerForm.addEventListener('submit', handleRegisterSubmit);
}