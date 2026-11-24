'use strict';

// Match the uppercase, number, and symbol requirements supported by Firebase Auth.
const symbols = '^$*.[]{}()?"!@#%&/\\,><\':;|_~';

function validNewPassword(value) {
  return typeof value === 'string' && value.length >= 12 && value.length <= 128 &&
    /[A-Z]/.test(value) && /[0-9]/.test(value) && [...value].some(character => symbols.includes(character));
}

module.exports = { validNewPassword };
