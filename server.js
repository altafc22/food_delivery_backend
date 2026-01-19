const express = require("express");
const http = require("http");
const { sequelize } = require("./models");
const setupWebSockets = require("./sockets/tracking");
require("dotenv").config();

// Import Routes
const authRoutes = require("./routes/auth");
const orderRoutes = require("./routes/orders");
const paymentRoutes = require("./routes/payments");
const restaurantRoutes = require("./routes/restaurants");
const restaurantOwnerRoutes = require("./routes/restaurantOwner");
const notificationRoutes = require("./routes/notifications");
const imageRoutes = require("./routes/images");
const categoryRoutes = require("./routes/categories");
const addressRoutes = require("./routes/addresses");
const cartRoutes = require("./routes/cart");
const riderRoutes = require("./routes/rider"); // You need to ensure this file exists based on RiderService

const app = express();
const server = http.createServer(app);

// Middleware
app.use(express.json());

// Register All Routes
app.use("/auth", authRoutes);
app.use("/addresses", addressRoutes);
app.use("/categories", categoryRoutes);
app.use("/restaurants", restaurantRoutes);
app.use("/restaurant-owner", restaurantOwnerRoutes);
app.use("/cart", cartRoutes);
app.use("/orders", orderRoutes);
app.use("/payments", paymentRoutes);
app.use("/notifications", notificationRoutes);
app.use("/images", imageRoutes);
app.use("/rider", riderRoutes);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({
    status: err.status || 500,
    message: err.message || "Internal Server Error",
  });
});

// Initialize Database, WebSockets, and Start Server
sequelize
  .sync({ alter: true }) // 'alter: true' updates tables if models change
  .then(() => {
    console.log("✅ Database synced successfully");

    // Setup WebSockets for Tracking
    setupWebSockets(server);

    // Start Listening
    const PORT = process.env.PORT || 8080;
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });
  })
  .catch((err) => {
    console.error("❌ Database synchronization failed:", err);
  });

module.exports = app; // Export for testing if needed
