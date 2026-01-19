const express = require("express");
const router = express.Router();
const AddressService = require("../services/AddressService");
const authenticate = require("../middleware/auth");
const GeocodingService = require("../services/GeocodingService");

router.use(authenticate);

router.get("/", async (req, res) => {
  const userId = req.user.userId;
  const addresses = await AddressService.getAddressesByUser(userId);
  res.json({ addresses });
});

router.post("/", async (req, res) => {
  const userId = req.user.userId;
  const addressData = req.body;
  // Expects: addressLine1, city, etc.
  const id = await AddressService.addAddress(userId, addressData);
  res.status(201).json({ id, message: "Address added successfully" });
});

router.put("/:id", async (req, res) => {
  const { id } = req.params;
  const addressData = req.body;

  // Authorization check: Verify address belongs to user
  const existing = await AddressService.getAddressById(id);
  if (!existing || existing.userId !== req.user.userId) {
    return res.status(403).json({ status: 403, message: "Not authorized" });
  }

  const success = await AddressService.updateAddress(id, addressData);
  if (success) res.json({ message: "Address updated successfully" });
  else res.status(404).json({ status: 404, message: "Address not found" });
});

router.delete("/:id", async (req, res) => {
  const { id } = req.params;

  // Authorization check
  const existing = await AddressService.getAddressById(id);
  if (!existing || existing.userId !== req.user.userId) {
    return res.status(403).json({ status: 403, message: "Not authorized" });
  }

  const success = await AddressService.deleteAddress(id);
  if (success) res.json({ message: "Address deleted successfully" });
  else res.status(404).json({ status: 404, message: "Address not found" });
});

router.post("/reverse-geocode", async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    const address = await GeocodingService.reverseGeocode(latitude, longitude);
    res.json(address);
  } catch (e) {
    res.status(400).json({ message: e.message });
  }
});

module.exports = router;
