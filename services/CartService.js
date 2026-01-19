const { Cart, MenuItem, Restaurant, sequelize } = require("../models");

exports.getCartItems = async (userId) => {
  // Joins Cart with MenuItem to get details
  const items = await Cart.findAll({
    where: { userId },
    include: [{ model: MenuItem }],
  });

  // Map to match Ktor structure if necessary, though Sequelize structure is usually sufficient.
  // Ktor returns a flat object, Sequelize returns nested.
  // We will handle flattening in the route if strictly needed,
  // but usually frontend adapts or we map here.
  return items;
};

exports.addToCart = async (userId, restaurantId, menuItemId, quantity) => {
  // Check if item exists
  const existing = await Cart.findOne({
    where: { userId, menuItemId },
  });

  if (existing) {
    existing.quantity += quantity;
    await existing.save();
    return existing.id;
  } else {
    const newItem = await Cart.create({
      userId,
      restaurantId,
      menuItemId,
      quantity,
      addedAt: new Date(),
    });
    return newItem.id;
  }
};

exports.updateQuantity = async (cartItemId, quantity) => {
  const result = await Cart.update({ quantity }, { where: { id: cartItemId } });
  return result[0] > 0;
};

exports.removeItem = async (cartItemId) => {
  const result = await Cart.destroy({ where: { id: cartItemId } });
  return result > 0;
};

exports.clearCart = async (userId) => {
  const result = await Cart.destroy({ where: { userId } });
  return result > 0;
};
