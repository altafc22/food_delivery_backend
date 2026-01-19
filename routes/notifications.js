const express = require("express");
const router = express.Router();
const NotificationService = require("../services/NotificationService");
const { User } = require("../models");
const authenticate = require("../middleware/auth");

router.use(authenticate);

router.get("/", async (req, res) => {
  const notifications = await NotificationService.getNotifications(
    req.user.userId,
  );
  const unreadCount = await NotificationService.getUnreadCount(req.user.userId);
  res.json({ notifications, unreadCount });
});

router.post("/:id/read", async (req, res) => {
  await NotificationService.markAsRead(req.params.id);
  res.json({ message: "Marked as read" });
});

router.put("/fcm-token", async (req, res) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ message: "Token required" });

  await User.update({ fcmToken: token }, { where: { id: req.user.userId } });
  res.json({ message: "FCM token updated" });
});

module.exports = router;
