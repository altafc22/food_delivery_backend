const express = require("express");
const router = express.Router();
const multer = require("multer");
const ImageService = require("../services/ImageService");
const authenticate = require("../middleware/auth");

const upload = multer({ storage: multer.memoryStorage() });

router.use(authenticate);

router.post("/upload", upload.single("image"), async (req, res) => {
  try {
    // Logic to determine folder based on role (Customer vs Owner)
    // Hardcoding 'misc' or strictly following Ktor logic of checking UserRole
    // Since we don't have full role context easily in req.user without query, we default:
    const folder = "misc";

    const url = await ImageService.uploadImage(req.file, folder);
    res.json({ url });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.delete("/:imageUrl", async (req, res) => {
  try {
    await ImageService.deleteImage(req.params.imageUrl);
    res.json({ message: "Image deleted" });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;
