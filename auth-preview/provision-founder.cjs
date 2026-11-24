'use strict';

const { emulatorServices } = require('./server.cjs');

async function grantFounder(email) {
  if (!email) throw new Error('Supply the email address of a verified local demo account.');
  const { auth } = emulatorServices();
  const user = await auth.getUserByEmail(email);
  if (user.disabled || !user.emailVerified) throw new Error('Use an enabled, verified demo account.');
  await auth.setCustomUserClaims(user.uid, { ...user.customClaims, founder: true });
  console.log('Founder access added. Sign out, then sign in again to refresh the role.');
}

grantFounder(process.argv[2]).catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
