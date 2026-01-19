const express = require("express");
const router = express.Router();
const {
  Order,
  OrderItem,
  Cart,
  MenuItem,
  Address,
  Restaurant,
} = require("../models");
const { v4: uuidv4 } = require("uuid");
const authenticate = require("../middleware/auth");

router.use(authenticate);

// Place Order
router.post("/", async (req, res) => {
  const userId = req.user.userId;
  const { addressId } = req.body;

  try {
    // 1. Get Cart Items
    const cartItems = await Cart.findAll({
      where: { userId },
      include: [MenuItem],
    });

    if (cartItems.length === 0)
      return res.status(400).json({ status: 400, message: "Cart empty" });

    // 2. Validation (Same Restaurant)
    const restaurantId = cartItems[0].restaurantId;
    const allSame = cartItems.every((i) => i.restaurantId === restaurantId);
    if (!allSame)
      return res
        .status(400)
        .json({ status: 400, message: "Mixed restaurants" });

    // 3. Calc Total
    const totalAmount = cartItems.reduce(
      (sum, item) => sum + item.quantity * item.menu_item.price,
      0,
    );

    // 4. Create Order
    const order = await Order.create({
      userId,
      restaurantId,
      addressId,
      totalAmount,
      status: "PENDING_ACCEPTANCE",
      paymentStatus: "Pending", // Simplified for brevity
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // 5. Create Order Items & Clear Cart
    for (const item of cartItems) {
      await OrderItem.create({
        orderId: order.id,
        menuItemId: item.menuItemId,
        quantity: item.quantity,
      });
      await item.destroy();
    }

    // Notify Restaurant Owner (Logic omitted for brevity, uses NotificationService)

    res.json({ id: order.id, message: "Order placed successfully" });
  } catch (e) {
    res.status(400).json({ status: 400, message: e.message });
  }
});

// Get Orders
router.get("/", async (req, res) => {
  const userId = req.user.userId;
  const orders = await Order.findAll({
    where: { userId },
    include: [
      { model: Restaurant },
      { model: OrderItem, include: [MenuItem] }, // To get item names
      // Address fetching logic needs a join or separate fetch
    ],
  });

  // Transform to match exactly Ktor response structure if needed
  // Ktor returns a specific structure with OrderItems containing menuItemName
  // Node sequelize returns nested objects. You might need a map function here.

  res.json({ orders });
});

module.exports = router;
