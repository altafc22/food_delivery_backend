// This file assumes you have the models imported
const { Cart, MenuItem } = require("../models");

exports.getCheckoutDetails = async (userId) => {
  const cartItems = await Cart.findAll({
    where: { userId },
    include: [{ model: MenuItem }],
  });

  if (cartItems.length === 0) {
    return {
      subTotal: 0.0,
      totalAmount: 0.0,
      tax: 0.0,
      deliveryFee: 0.0,
    };
  }

  let subTotal = 0.0;
  cartItems.forEach((item) => {
    subTotal += item.quantity * item.menu_item.price; // Sequelize uses snake_case model name by default or alias
  });

  const tax = subTotal * 0.1; // 10% tax
  const deliveryFee = 1.0;
  const totalAmount = subTotal + tax + deliveryFee;

  return {
    subTotal,
    totalAmount,
    tax,
    deliveryFee,
  };
};
