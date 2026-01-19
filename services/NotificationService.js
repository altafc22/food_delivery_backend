const { Notification, User } = require("../models");
const FirebaseService = require("./FirebaseService");

exports.createNotification = async (
  userId,
  title,
  message,
  type,
  orderId = null,
) => {
  // 1. Save to DB
  const notif = await Notification.create({
    userId,
    title,
    message,
    type,
    orderId,
    isRead: false,
  });

  // 2. Send FCM
  const user = await User.findByPk(userId);
  if (user && user.fcmToken) {
    await FirebaseService.sendNotification(user.fcmToken, title, message, {
      type,
      orderId: orderId ? orderId.toString() : "",
      notificationId: notif.id.toString(),
    });
  }
  return notif.id;
};

exports.getNotifications = async (userId) => {
  return await Notification.findAll({
    where: { userId },
    order: [["createdAt", "DESC"]],
  });
};

exports.markAsRead = async (id) => {
  await Notification.update({ isRead: true }, { where: { id } });
};

exports.getUnreadCount = async (userId) => {
  return await Notification.count({ where: { userId, isRead: false } });
};
