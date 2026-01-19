const {
  Order,
  OrderItem,
  Cart,
  MenuItem,
  Restaurant,
  Address,
  User,
  sequelize,
} = require("../models");
const NotificationService = require("./NotificationService");

exports.getCheckoutDetails = async (userId) => {
  const cartItems = await Cart.findAll({
    where: { userId },
    include: [{ model: MenuItem }],
  });
  if (cartItems.length === 0)
    return { subTotal: 0, totalAmount: 0, tax: 0, deliveryFee: 0 };

  let subTotal = 0.0;
  cartItems.forEach(
    (item) => (subTotal += item.quantity * item.menu_item.price),
  );
  const tax = subTotal * 0.1;
  const deliveryFee = 1.0;
  return {
    subTotal,
    totalAmount: subTotal + tax + deliveryFee,
    tax,
    deliveryFee,
  };
};

exports.placeOrder = async (userId, addressId, paymentIntentId = null) => {
  const cartItems = await Cart.findAll({
    where: { userId },
    include: [{ model: MenuItem }],
  });
  if (cartItems.length === 0) throw new Error("Cart is empty");

  const restaurantId = cartItems[0].restaurantId;
  const details = await exports.getCheckoutDetails(userId);

  const order = await Order.create({
    userId,
    restaurantId,
    addressId,
    totalAmount: details.totalAmount,
    status: "PENDING_ACCEPTANCE",
    paymentStatus: paymentIntentId ? "Paid" : "Pending",
    stripePaymentIntentId: paymentIntentId,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  for (const item of cartItems) {
    await OrderItem.create({
      orderId: order.id,
      menuItemId: item.menuItemId,
      quantity: item.quantity,
    });
    await item.destroy();
  }

  // Notify Restaurant Owner
  const restaurant = await Restaurant.findByPk(restaurantId);
  await NotificationService.createNotification(
    restaurant.ownerId,
    "New Order Received",
    `Order #${order.id} waiting`,
    "order",
    order.id,
  );

  return order.id;
};

exports.handleOrderAction = async (orderId, ownerId, action, reason) => {
  const order = await Order.findByPk(orderId, { include: [Restaurant] });
  if (!order || order.restaurant.ownerId !== ownerId)
    throw new Error("Unauthorized or Not Found");

  if (action === "ACCEPT") order.status = "ACCEPTED";
  else if (action === "REJECT") order.status = "REJECTED";
  else throw new Error("Invalid Action");

  await order.save();

  const msg =
    action === "ACCEPT"
      ? "Your order has been accepted"
      : `Order rejected: ${reason || ""}`;
  await NotificationService.createNotification(
    order.userId,
    "Order Update",
    msg,
    "ORDER_STATUS",
    order.id,
  );

  return true;
};

exports.updateStatus = async (orderId, status) => {
  const order = await Order.findByPk(orderId);
  if (!order) throw new Error("Order not found");

  order.status = status;
  order.updatedAt = new Date();
  await order.save();

  await NotificationService.createNotification(
    order.userId,
    "Order Status Updated",
    `Status: ${status}`,
    "order",
    order.id,
  );
  return true;
};

exports.getOrderByPaymentIntent = async (paymentIntentId) => {
  return await Order.findOne({
    where: { stripePaymentIntentId: paymentIntentId },
  });
};
