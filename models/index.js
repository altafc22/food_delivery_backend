const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");
const { v4: uuidv4 } = require("uuid");

const User = sequelize.define("users", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  name: { type: DataTypes.STRING, allowNull: false },
  email: { type: DataTypes.STRING, allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING, field: "password_hash" },
  authProvider: { type: DataTypes.STRING, field: "auth_provider" },
  role: { type: DataTypes.STRING },
  fcmToken: { type: DataTypes.STRING, field: "fcm_token" },
  createdAt: {
    type: DataTypes.DATE,
    field: "created_at",
    defaultValue: DataTypes.NOW,
  },
});

const Restaurant = sequelize.define("restaurants", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  ownerId: { type: DataTypes.UUID, field: "owner_id" },
  name: { type: DataTypes.STRING },
  address: { type: DataTypes.STRING },
  categoryId: { type: DataTypes.UUID, field: "category_id" },
  imageUrl: { type: DataTypes.STRING, field: "image_url" },
  latitude: { type: DataTypes.DOUBLE },
  longitude: { type: DataTypes.DOUBLE },
  createdAt: {
    type: DataTypes.DATE,
    field: "created_at",
    defaultValue: DataTypes.NOW,
  },
});

const MenuItem = sequelize.define("menu_items", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  restaurantId: { type: DataTypes.UUID, field: "restaurant_id" },
  name: { type: DataTypes.STRING },
  description: { type: DataTypes.STRING(1000) },
  price: { type: DataTypes.DOUBLE },
  imageUrl: { type: DataTypes.STRING, field: "image_url" },
  arModelUrl: { type: DataTypes.STRING, field: "ar_model_url" },
  category: { type: DataTypes.STRING },
  isAvailable: {
    type: DataTypes.BOOLEAN,
    field: "is_available",
    defaultValue: true,
  },
  createdAt: {
    type: DataTypes.DATE,
    field: "created_at",
    defaultValue: DataTypes.NOW,
  },
});

const Order = sequelize.define("orders", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: { type: DataTypes.UUID, field: "user_id" },
  restaurantId: { type: DataTypes.UUID, field: "restaurant_id" },
  riderId: { type: DataTypes.UUID, field: "rider_id", allowNull: true },
  addressId: { type: DataTypes.UUID, field: "address_id" },
  status: { type: DataTypes.STRING, defaultValue: "Pending" },
  paymentStatus: {
    type: DataTypes.STRING,
    field: "payment_status",
    defaultValue: "Pending",
  },
  stripePaymentIntentId: {
    type: DataTypes.STRING,
    field: "stripe_payment_intent_id",
  },
  totalAmount: { type: DataTypes.DOUBLE, field: "total_amount" },
  createdAt: {
    type: DataTypes.DATE,
    field: "created_at",
    defaultValue: DataTypes.NOW,
  },
  updatedAt: {
    type: DataTypes.DATE,
    field: "updated_at",
    defaultValue: DataTypes.NOW,
  },
});

const OrderItem = sequelize.define("order_items", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  orderId: { type: DataTypes.UUID, field: "order_id" },
  menuItemId: { type: DataTypes.UUID, field: "menu_item_id" },
  quantity: { type: DataTypes.INTEGER },
});

const Address = sequelize.define("addresses", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: { type: DataTypes.UUID, field: "user_id" },
  addressLine1: { type: DataTypes.STRING, field: "address_line1" },
  addressLine2: { type: DataTypes.STRING, field: "address_line2" },
  city: { type: DataTypes.STRING },
  state: { type: DataTypes.STRING },
  zipCode: { type: DataTypes.STRING, field: "zip_code" },
  country: { type: DataTypes.STRING },
  latitude: { type: DataTypes.DOUBLE },
  longitude: { type: DataTypes.DOUBLE },
});

const Cart = sequelize.define("cart", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: { type: DataTypes.UUID, field: "user_id" },
  restaurantId: { type: DataTypes.UUID, field: "restaurant_id" },
  menuItemId: { type: DataTypes.UUID, field: "menu_item_id" },
  quantity: { type: DataTypes.INTEGER },
  addedAt: {
    type: DataTypes.DATE,
    field: "added_at",
    defaultValue: DataTypes.NOW,
  },
});

const RiderLocation = sequelize.define("rider_locations", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  riderId: { type: DataTypes.UUID, field: "rider_id" },
  latitude: { type: DataTypes.DOUBLE },
  longitude: { type: DataTypes.DOUBLE },
  isAvailable: { type: DataTypes.BOOLEAN, field: "is_available" },
  lastUpdated: {
    type: DataTypes.DATE,
    field: "last_updated",
    defaultValue: DataTypes.NOW,
  },
});

const Notification = sequelize.define("notifications", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  userId: { type: DataTypes.UUID, field: "user_id" },
  title: { type: DataTypes.STRING },
  message: { type: DataTypes.STRING(1000) },
  type: { type: DataTypes.STRING },
  orderId: { type: DataTypes.UUID, field: "order_id" },
  isRead: { type: DataTypes.BOOLEAN, field: "is_read", defaultValue: false },
  createdAt: {
    type: DataTypes.DATE,
    field: "created_at",
    defaultValue: DataTypes.NOW,
  },
});

const RiderRejection = sequelize.define("rider_rejections", {
  id: {
    type: DataTypes.UUID,
    defaultValue: DataTypes.UUIDV4,
    primaryKey: true,
  },
  riderId: { type: DataTypes.UUID, field: "rider_id" },
  orderId: { type: DataTypes.UUID, field: "order_id" },
  createdAt: {
    type: DataTypes.DATE,
    field: "created_at",
    defaultValue: DataTypes.NOW,
  },
});

// Relationships
User.hasMany(Address, { foreignKey: "userId" });
Restaurant.belongsTo(User, { as: "owner", foreignKey: "ownerId" });
MenuItem.belongsTo(Restaurant, { foreignKey: "restaurantId" });
Order.belongsTo(User, { foreignKey: "userId" });
Order.belongsTo(Restaurant, { foreignKey: "restaurantId" });
Order.hasMany(OrderItem, { foreignKey: "orderId" });
OrderItem.belongsTo(MenuItem, { foreignKey: "menuItemId" });
Cart.belongsTo(MenuItem, { foreignKey: "menuItemId" });

module.exports = {
  sequelize,
  User,
  Restaurant,
  MenuItem,
  Order,
  OrderItem,
  Address,
  Cart,
  RiderLocation,
  Notification,
  RiderRejection
};
