const express = require('express');
const router = express.Router();
const OwnerService = require('../services/RestaurantOwnerService');
const OrderService = require('../services/OrderService');
const authenticate = require('../middleware/auth');

router.use(authenticate);

router.get('/orders', async (req, res) => {
    try {
        const status = req.query.status;
        const orders = await OwnerService.getRestaurantOrders(req.user.userId, status);
        res.json({ orders });
    } catch (e) {
        res.status(500).json({ status: 500, message: e.message });
    }
});

router.get('/statistics', async (req, res) => {
    try {
        const stats = await OwnerService.getStatistics(req.user.userId);
        res.json(stats);
    } catch (e) {
        res.status(500).json({ status: 500, message: e.message });
    }
});

router.patch('/orders/:orderId/status', async (req, res) => {
    try {
        const { status } = req.body;
        // Logic validation matches Ktor
        await OrderService.updateStatus(req.params.orderId, status);
        res.json({ message: "Order status updated successfully" });
    } catch (e) {
        res.status(400).json({ status: 400, message: e.message });
    }
});

// Update Profile
router.put('/profile', async (req, res) => {
    try {
        const success = await OwnerService.updateProfile(req.user.userId, req.body);
        if (success) res.json({ message: "Profile updated" });
        else res.status(404).json({ message: "Not found" });
    } catch (e) {
        res.status(500).json({ message: e.message });
    }
});

module.exports = router;