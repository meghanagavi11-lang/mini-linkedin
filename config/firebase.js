const admin = require('firebase-admin');
const path = require('path');

let serviceAccount;
try {
  serviceAccount = require(path.join(__dirname, 'serviceAccountKey.json'));
} catch (err) {
  console.warn('WARNING: serviceAccountKey.json not found. Firebase Admin SDK will not initialize.');
  module.exports = admin;
  return;
}

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
  console.log('Firebase Admin initialized.');
}

module.exports = admin;
