const express = require("express");
const router = express.Router();
const { sequelize } = require("../models"); // Or specific Category model

// Service Logic inline or separated
const getAllCategories = async () => {
  // Assuming 'categories' model is defined in models/index.js (I added it below)
  return await sequelize.models.categories.findAll();
};

const addCategory = async (name) => {
  const cat = await sequelize.models.categories.create({
    name,
    imageUrl: "", // Default or passed
    createdAt: new Date(),
  });
  return cat.id;
};

// Public Route
router.get("/", async (req, res) => {
  const categories = await getAllCategories();
  res.json({ data: categories });
});

// Admin Route (Needs Auth)
const authenticate = require("../middleware/auth");
router.post("/", authenticate, async (req, res) => {
  const { name } = req.body;
  if (!name)
    return res.status(400).json({ status: 400, message: "Name is required" });

  const id = await addCategory(name);
  res.json({ id, message: "Category added successfully" });
});

module.exports = router;
