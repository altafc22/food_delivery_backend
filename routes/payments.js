const express = require("express");
const router = express.Router();
const PaymentService = require("../services/PaymentService");
const authenticate = require("../middleware/auth");

// Webhook (No Auth)
router.post(
  "/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      const sig = req.headers["stripe-signature"];
      await PaymentService.handleWebhook(req.body, sig);
      res.json({ success: true });
    } catch (e) {
      res.status(400).send(e.message);
    }
  },
);

// Protected Routes
router.use(authenticate);

router.post("/create-sheet", async (req, res) => {
  try {
    const { addressId } = req.body;
    const result = await PaymentService.createPaymentSheet(
      req.user.userId,
      addressId,
    );
    res.json(result);
  } catch (e) {
    res.status(400).json({ status: 400, message: e.message });
  }
});

router.post("/create-intent", async (req, res) => {
  try {
    const { addressId } = req.body;
    const result = await PaymentService.createPaymentIntent(
      req.user.userId,
      addressId,
    );
    res.json(result);
  } catch (e) {
    res.status(400).json({ status: 400, message: e.message });
  }
});

router.post("/confirm/:paymentIntentId", async (req, res) => {
  try {
    const { paymentIntentId } = req.params;
    const result = await PaymentService.confirmAndPlaceOrder(
      req.user.userId,
      paymentIntentId,
    );
    res.json(result);
  } catch (e) {
    res.status(400).json({ status: 400, message: e.message });
  }
});

module.exports = router;
