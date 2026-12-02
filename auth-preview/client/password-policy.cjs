'use strict';

// Match the uppercase, number, and symbol requirements supported by Firebase Auth.
const symbols = '^$*.[]{}()?"!@#%&/\\,><\':;|_~';

function newPasswordChecks(value) {
  const password = typeof value === 'string' ? value : '';
  return {
    length: password.length >= 12 && password.length <= 128,
    uppercase: /[A-Z]/.test(password),
    number: /[0-9]/.test(password),
    symbol: [...password].some(character => symbols.includes(character))
  };
}

function validNewPassword(value) {
  return Object.values(newPasswordChecks(value)).every(Boolean);
}

module.exports = { newPasswordChecks, validNewPassword };
