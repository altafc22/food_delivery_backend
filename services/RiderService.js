const {
  RiderLocation,
  Order,
  Restaurant,
  Address,
  User,
  RiderRejection,
  MenuItem,
  OrderItem,
  sequelize,
} = require("../models");
const { Client } = require("@googlemaps/google-maps-services-js");
const NotificationService = require("./NotificationService");
const googleClient = new Client({});
require("dotenv").config();

const EARTH_RADIUS_KM = 6371.0;

// Helper: Haversine Distance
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

  // Get rejected orders to exclude
  const rejections = await RiderRejection.findAll({ where: { riderId } });
  const rejectedIds = rejections.map((r) => r.orderId);

  const orders = await Order.findAll({
    where: { status: "READY", riderId: null },
    include: [{ model: Restaurant }, { model: Address }],
  });

  const results = [];
  for (const order of orders) {
    if (rejectedIds.includes(order.id)) continue;

    const dist = calculateDistance(
      riderLoc.latitude,
      riderLoc.longitude,
      order.restaurant.latitude,
      order.restaurant.longitude,
    );

    if (dist <= 6371.0) {
      // Search Radius
      const earnings = 2.0 + dist * 0.5 + order.totalAmount * 0.05;
      results.push({
        orderId: order.id,
        restaurantName: order.restaurant.name,
        restaurantAddress: order.restaurant.address,
        customerAddress: order.address ? order.address.addressLine1 : "",
        orderAmount: order.totalAmount,
        estimatedDistance: dist,
        estimatedEarning: earnings,
        createdAt: order.createdAt,
      });
    }
  }
  return results;
};

exports.acceptDeliveryRequest = async (riderId, orderId) => {
  const order = await Order.findByPk(orderId);
  if (!order || order.status !== "READY" || order.riderId) return false;

  order.riderId = riderId;
  order.status = "ASSIGNED";
  order.updatedAt = new Date();
  await order.save();

  // Notify Customer
  await NotificationService.createNotification(
    order.userId,
    "Delivery Update",
    "Your order has been assigned to a rider",
    "DELIVERY_STATUS",
    orderId,
  );

  // Notify Restaurant
  const restaurant = await Restaurant.findByPk(order.restaurantId);
  await NotificationService.createNotification(
    restaurant.ownerId,
    "Rider Assigned",
    "Rider assigned to order",
    "DELIVERY_STATUS",
    orderId,
  );

  return true;
};

exports.rejectDeliveryRequest = async (riderId, orderId) => {
  await RiderRejection.create({ riderId, orderId });
  return true;
};

exports.updateDeliveryStatus = async (riderId, orderId, status) => {
  const order = await Order.findOne({ where: { id: orderId, riderId } });
  if (!order) return false;

  let dbStatus = "";
  let message = "";

  if (status === "PICKED_UP") {
    dbStatus = "OUT_FOR_DELIVERY";
    message = "Your order has been picked up";
  } else if (status === "DELIVERED") {
    dbStatus = "DELIVERED";
    message = "Your order has been delivered";
  } else if (status === "FAILED") {
    dbStatus = "DELIVERY_FAILED";
    message = "Delivery failed";
  } else {
    return false;
  }

  order.status = dbStatus;
  await order.save();

  await NotificationService.createNotification(
    order.userId,
    "Delivery Update",
    message,
    "DELIVERY_STATUS",
    orderId,
  );
  return true;
};

exports.getActiveDeliveries = async (riderId) => {
  // Orders assigned to rider that are NOT delivered yet
  const orders = await Order.findAll({
    where: {
      riderId,
      status: ["ASSIGNED", "OUT_FOR_DELIVERY"],
    },
    include: [
      { model: Restaurant },
      { model: Address },
      { model: OrderItem, include: [MenuItem] },
    ],
    order: [["updatedAt", "DESC"]],
  });

  // Map to RiderDelivery structure
  return orders.map((o) => ({
    orderId: o.id,
    status: o.status,
    restaurant: o.restaurant,
    customer: o.address,
    items: o.order_items.map((i) => ({
      id: i.id,
      name: i.menu_item.name,
      quantity: i.quantity,
      price: i.menu_item.price,
    })),
    totalAmount: o.totalAmount,
    estimatedEarning: 0, // Calc if needed
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  }));
};

exports.getDeliveryPath = async (riderId, orderId) => {
  const order = await Order.findOne({
    where: { id: orderId },
    include: [{ model: Restaurant }, { model: Address }],
  });
  const riderLoc = await RiderLocation.findOne({ where: { riderId } });

  if (!order || !riderLoc) throw new Error("Data missing");

  const isPickedUp = order.status === "OUT_FOR_DELIVERY";

  const origin = [riderLoc.latitude, riderLoc.longitude];
  const destination = [order.address.latitude, order.address.longitude];
  const waypoints = !isPickedUp
    ? [[order.restaurant.latitude, order.restaurant.longitude]]
    : [];

  const response = await googleClient.directions({
    params: {
      origin,
      destination,
      waypoints,
      mode: "driving",
      key: process.env.GOOGLE_MAPS_KEY,
    },
  });

  const route = response.data.routes[0];
  return {
    currentLocation: {
      latitude: riderLoc.latitude,
      longitude: riderLoc.longitude,
      address: "Current",
    },
    nextStop: isPickedUp
      ? {
          latitude: order.address.latitude,
          longitude: order.address.longitude,
          address: "Customer",
        }
      : {
          latitude: order.restaurant.latitude,
          longitude: order.restaurant.longitude,
          address: "Restaurant",
        },
    finalDestination: {
      latitude: order.address.latitude,
      longitude: order.address.longitude,
      address: "Customer",
    },
    polyline: route.overview_polyline.points,
    estimatedTime: Math.round(
      route.legs.reduce((acc, leg) => acc + leg.duration.value, 0) / 60,
    ),
    deliveryPhase: isPickedUp ? "TO_CUSTOMER" : "TO_RESTAURANT",
  };
};
