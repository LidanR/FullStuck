// input validation helpers using regex

// allow 3-16 english letters, digits, or underscores
function isValidUsername(username) {
  return /^[a-zA-Z0-9_]{3,16}$/.test(username.trim());
}

// allow 2-40 hebrew/english letters, spaces, apostrophes, or hyphens
function isValidFullName(fullName) {
  return /^[a-zA-Z\u0590-\u05FF\s'-]{2,40}$/.test(fullName.trim());
}

// basic email format check
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

// require at least 6 chars with one letter and one digit
function isValidPassword(password) {
  const hasMinLength = password.length >= 6;
  const hasLetter = /[a-zA-Z\u0590-\u05FF]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  return hasMinLength && hasLetter && hasDigit;
}

// trim edges and collapse repeated spaces
function cleanInput(text) {
  return text.trim().replace(/\s+/g, ' ');
}