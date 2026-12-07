// Input validation helpers using Regular Expressions (RegEx)

function isValidUsername(username) {
  return /^[a-zA-Z0-9_]{3,16}$/.test(username.trim());
}

function isValidFullName(fullName) {
  return /^[a-zA-Z\u0590-\u05FF\s'-]{2,40}$/.test(fullName.trim());
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

function isValidPassword(password) {
  const hasMinLength = password.length >= 6;
  const hasLetter = /[a-zA-Z\u0590-\u05FF]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  return hasMinLength && hasLetter && hasDigit;
}

function cleanInput(text) {
  return text.trim().replace(/\s+/g, ' ');
}
