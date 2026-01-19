const { MenuItem } = require("../models");

exports.getByRestaurant = async (restaurantId) => {
  return await MenuItem.findAll({ where: { restaurantId } });
};

exports.addMenuItem = async (restaurantId, data) => {
  const item = await MenuItem.create({ ...data, restaurantId });
  return item.id;
};

exports.updateMenuItem = async (itemId, data) => {
  const [updated] = await MenuItem.update(data, { where: { id: itemId } });
  return updated > 0;
};

exports.deleteMenuItem = async (itemId) => {
  const deleted = await MenuItem.destroy({ where: { id: itemId } });
  return deleted > 0;
};
