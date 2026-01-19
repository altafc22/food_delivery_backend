const express = require("express");
const router = express.Router();
const CartService = require("../services/CartService");
const OrderService = require("../services/OrderService"); // To get checkout details
const authenticate = require("../middleware/auth");

router.use(authenticate);

// GET /cart
router.get("/", async (req, res) => {
  try {
    const userId = req.user.userId;
    const cartItems = await CartService.getCartItems(userId);
    const checkoutDetails = await OrderService.getCheckoutDetails(userId);

    // Exact structure: CartResponse(items, checkoutDetails)
    res.json({
      items: cartItems,
      checkoutDetails: checkoutDetails,
    });
  } catch (e) {
    res.status(500).json({ status: 500, message: e.message });
  }
});

// POST /cart
router.post("/", async (req, res) => {
  try {
    const userId = req.user.userId;
    const { restaurantId, menuItemId, quantity } = req.body;

    if (!restaurantId || !menuItemId || !quantity) {
      return res
        .status(400)
        .json({ status: 400, message: "Missing required fields" });
    }

    const id = await CartService.addToCart(
      userId,
      restaurantId,
      menuItemId,
      quantity,
    );
    res.json({ id: id, message: "Item added to cart" });
  } catch (e) {
    res.status(500).json({ status: 500, message: e.message });
  }
});

// PATCH /cart
router.patch("/", async (req, res) => {
  try {
    const { cartItemId, quantity } = req.body;
    if (quantity === 0)
      return res
        .status(400)
        .json({ status: 400, message: "Quantity cannot be zero" });

    const success = await CartService.updateQuantity(cartItemId, quantity);
    if (success) res.json({ message: "Cart item updated successfully" });
    else res.status(404).json({ status: 404, message: "Cart item not found" });
  } catch (e) {
    res.status(500).json({ status: 500, message: e.message });
  }
});

// DELETE /cart/{cartItemId}
router.delete("/:cartItemId", async (req, res) => {
  try {
    const { cartItemId } = req.params;
    const success = await CartService.removeItem(cartItemId);
    if (success) res.json({ message: "Cart item removed successfully" });
    else res.status(404).json({ status: 404, message: "Cart item not found" });
  } catch (e) {
    res.status(500).json({ status: 500, message: e.message });
  }
});

// DELETE /cart (Clear cart)
router.delete("/", async (req, res) => {
  try {
    const userId = req.user.userId;
    const success = await CartService.clearCart(userId);
    if (success) res.json({ message: "Cart cleared successfully" });
    else
      res
        .status(400)
        .json({ status: 400, message: "Failed to clear the cart" });
  } catch (e) {
    res.status(500).json({ status: 500, message: e.message });
  }
});

module.exports = router;
