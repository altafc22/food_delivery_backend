const {
  RiderLocation,
  Order,
  Restaurant,
  Address,
  User,
  sequelize,
} = require("../models");
const { Op } = require("sequelize");
const { v4: uuidv4 } = require("uuid");
const notificationService = require("./NotificationService");

const EARTH_RADIUS_KM = 6371.0;

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
};

exports.updateLocation = async (riderId, lat, lon) => {
  const [location, created] = await RiderLocation.findOrCreate({
    where: { riderId },
    defaults: {
      latitude: lat,
      longitude: lon,
      isAvailable: true,
      lastUpdated: new Date(),
    },
  });
  if (!created) {
    location.latitude = lat;
    location.longitude = lon;
    location.lastUpdated = new Date();
    await location.save();
  }
};

exports.getAvailableDeliveries = async (riderId) => {
  const riderLoc = await RiderLocation.findOne({ where: { riderId } });
  if (!riderLoc) return [];

  // Find orders READY and no rider assigned
  const orders = await Order.findAll({
    where: { status: "READY", riderId: null },
    include: [{ model: Restaurant }, { model: Address }], // Assuming Address relationship exists on Order
  });

  const results = [];
  for (const order of orders) {
    // Here you would implement the check for rejected orders from the RiderRejections table

    const dist = calculateDistance(
      riderLoc.latitude,
      riderLoc.longitude,
      order.restaurant.latitude,
      order.restaurant.longitude,
    );

    if (dist <= 6371.0) {
      // Using the constant from your file
      // Calculate earnings logic matches your file
      const earnings = 2.0 + dist * 0.5 + order.totalAmount * 0.05;

      results.push({
        orderId: order.id,
        restaurantName: order.restaurant.name,
        restaurantAddress: order.restaurant.address,
        customerAddress: await getAddressString(order.addressId), // Helper needed
        orderAmount: order.totalAmount,
        estimatedDistance: dist,
        estimatedEarning: earnings,
        createdAt: order.createdAt,
      });
    }
  }
  return results;
};

// Helper to get address string
async function getAddressString(addressId) {
  const addr = await Address.findByPk(addressId);
  return addr ? addr.addressLine1 : "";
}
