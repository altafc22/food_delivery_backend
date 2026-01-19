const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json"); // You must provide this file

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

module.exports = admin;
