const { Restaurant, sequelize } = require("../models");

// Haversine Formula
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

exports.addRestaurant = async (ownerId, data) => {
  const restaurant = await Restaurant.create({ ...data, ownerId });
  return restaurant.id;
};

exports.getNearbyRestaurants = async (lat, lon, categoryId) => {
  const whereClause = {};
  if (categoryId) whereClause.categoryId = categoryId;

  const allRestaurants = await Restaurant.findAll({ where: whereClause });

  // Filter by distance <= 5km
  return allRestaurants.filter((r) => {
    const dist = calculateDistance(lat, lon, r.latitude, r.longitude);
    if (dist <= 5.0) {
      r.dataValues.distance = dist; // Attach distance to result
      return true;
    }
    return false;
  });
};

exports.getRestaurantById = async (id) => {
  return await Restaurant.findByPk(id);
};
