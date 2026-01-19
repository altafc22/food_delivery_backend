const express = require("express");
const router = express.Router();
const RiderService = require("../services/RiderService");
const authenticate = require("../middleware/auth");

router.use(authenticate);

// Update rider location
// Endpoint: POST /rider/location
router.post("/location", async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    if (!latitude || !longitude) {
      return res
        .status(400)
        .json({ message: "Latitude and longitude required" });
    }
    await RiderService.updateLocation(req.user.userId, latitude, longitude);
    res.json({ message: "Location updated successfully" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Get available deliveries
// Endpoint: GET /rider/deliveries/available
router.get("/deliveries/available", async (req, res) => {
  try {
    const deliveries = await RiderService.getAvailableDeliveries(
      req.user.userId,
    );
    res.json({ data: deliveries });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Accept delivery
// Endpoint: POST /rider/deliveries/{orderId}/accept
router.post("/deliveries/:orderId/accept", async (req, res) => {
  try {
    const { orderId } = req.params;
    const accepted = await RiderService.acceptDeliveryRequest(
      req.user.userId,
      orderId,
    );
    if (accepted) {
      res.json({ message: "Delivery request accepted" });
    } else {
      res
        .status(400)
        .json({ message: "Failed to accept. Order may be taken." });
    }
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Reject delivery
// Endpoint: POST /rider/deliveries/{orderId}/reject
router.post("/deliveries/:orderId/reject", async (req, res) => {
  try {
    const { orderId } = req.params;
    await RiderService.rejectDeliveryRequest(req.user.userId, orderId);
    res.json({ message: "Delivery request rejected" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Update delivery status (PICKED_UP, DELIVERED, etc.)
// Endpoint: POST /rider/deliveries/{orderId}/status
router.post("/deliveries/:orderId/status", async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body; // e.g., "PICKED_UP", "DELIVERED"

    const updated = await RiderService.updateDeliveryStatus(
      req.user.userId,
      orderId,
      status,
    );
    if (updated) {
      res.json({ message: "Delivery status updated successfully" });
    } else {
      res.status(400).json({ message: "Failed to update status" });
    }
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Get active deliveries (Orders currently assigned to this rider)
// Endpoint: GET /rider/deliveries/active
router.get("/deliveries/active", async (req, res) => {
  try {
    const activeDeliveries = await RiderService.getActiveDeliveries(
      req.user.userId,
    );
    res.json({ data: activeDeliveries });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Get delivery path (Directions)
// Endpoint: GET /rider/deliveries/{orderId}/path
router.get("/deliveries/:orderId/path", async (req, res) => {
  try {
    const { orderId } = req.params;
    const path = await RiderService.getDeliveryPath(req.user.userId, orderId);
    res.json(path);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
