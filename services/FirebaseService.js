const admin = require("../config/firebase");

exports.sendNotification = async (token, title, body, data = {}) => {
  try {
    const message = {
      token: token,
      notification: { title, body },
      data: data,
    };
    const response = await admin.messaging().send(message);
    console.log("FCM Sent:", response);
  } catch (e) {
    console.error("FCM Error:", e.message);
  }
};
