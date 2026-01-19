const express = require("express");
const router = express.Router();
const RestaurantService = require("../services/RestaurantService");
const MenuItemService = require("../services/MenuItemService");
const authenticate = require("../middleware/auth");

// Public: Get Nearby
router.get("/", async (req, res) => {
  const { lat, lon, categoryId } = req.query;
  if (!lat || !lon)
    return res.status(400).json({ status: 400, message: "Lat/Lon required" });

  const restaurants = await RestaurantService.getNearbyRestaurants(
    lat,
    lon,
    categoryId,
  );
  res.json({ data: restaurants });
});

// Public: Get Restaurant Details
router.get("/:id", async (req, res) => {
  const restaurant = await RestaurantService.getRestaurantById(req.params.id);
  if (!restaurant)
    return res.status(404).json({ status: 404, message: "Not found" });
  res.json({ data: restaurant });
});

// Public: Get Menu for Restaurant
router.get("/:id/menu", async (req, res) => {
  const items = await MenuItemService.getByRestaurant(req.params.id);
  res.json({ foodItems: items });
});

// Protected: Add Restaurant (Owner)
router.post("/", authenticate, async (req, res) => {
  const { name, address, latitude, longitude, categoryId } = req.body;
  try {
    const id = await RestaurantService.addRestaurant(req.user.userId, {
      name,
      address,
      latitude,
      longitude,
      categoryId,
    });
    res.json({ id, message: "Restaurant added successfully" });
  } catch (e) {
    res.status(400).json({ status: 400, message: e.message });
  }
});

// Protected: Add Menu Item
router.post("/:id/menu", authenticate, async (req, res) => {
  try {
    const id = await MenuItemService.addMenuItem(req.params.id, req.body);
    res.json({ id, message: "Menu item added successfully" });
  } catch (e) {
    res.status(400).json({ status: 400, message: e.message });
  }
});

module.exports = router;
