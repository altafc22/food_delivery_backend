const { Order, User, Address, sequelize } = require("../models");
const OrderService = require("./OrderService");
const AuthService = require("./AuthService");
const stripe = require("../config/stripe");
require("dotenv").config();

exports.createPaymentIntent = async (userId, addressId) => {
  // 1. Get Checkout Details
  const checkoutDetails = await OrderService.getCheckoutDetails(userId);
  const amountInCents = Math.round(checkoutDetails.totalAmount * 100);

  // 2. Get/Create Customer
  const customerId = await getOrCreateCustomer(userId);

  // 3. Create Ephemeral Key
  const ephemeralKey = await stripe.ephemeralKeys.create(
    { customer: customerId },
    { apiVersion: "2020-08-27" },
  );

  // 4. Create Payment Intent
  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInCents,
    currency: "usd",
    customer: customerId,
    metadata: {
      userId: userId,
      addressId: addressId,
    },
    automatic_payment_methods: { enabled: true },
  });

  return {
    paymentIntentClientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
    customerId: customerId,
    ephemeralKeySecret: ephemeralKey.secret,
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    amount: amountInCents,
    currency: "usd",
    status: paymentIntent.status,
  };
};

exports.createPaymentSheet = async (userId, addressId) => {
  const checkoutDetails = await OrderService.getCheckoutDetails(userId);
  const amountInCents = Math.round(checkoutDetails.totalAmount * 100);
  const customerId = await getOrCreateCustomer(userId);

  const ephemeralKey = await stripe.ephemeralKeys.create(
    { customer: customerId },
    { apiVersion: "2020-08-27" },
  );

  const paymentIntent = await stripe.paymentIntents.create({
    amount: amountInCents,
    currency: "usd",
    customer: customerId,
    metadata: {
      userId: userId,
      addressId: addressId,
    },
    automatic_payment_methods: { enabled: true },
  });

  return {
    paymentIntent: paymentIntent.client_secret,
    ephemeralKey: ephemeralKey.secret,
    customer: customerId,
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
  };
};

exports.handleWebhook = async (payload, sig) => {
  let event;
  try {
    event = stripe.webhooks.constructEvent(
      payload,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    throw new Error(`Webhook Error: ${err.message}`);
  }

  if (event.type === "payment_intent.succeeded") {
    const paymentIntent = event.data.object;
    await handleSuccessfulPayment(paymentIntent);
  } else if (event.type === "payment_intent.payment_failed") {
    console.log(`Payment failed: ${event.data.object.id}`);
  }
  return true;
};

// Helper: Handle Success
async function handleSuccessfulPayment(paymentIntent) {
  const userId = paymentIntent.metadata.userId;
  const addressId = paymentIntent.metadata.addressId;

  console.log(`Creating order for user: ${userId}`);
  // Place order using OrderService (logic replicated from Ktor)
  // Note: createOrder logic in OrderService needs to accept paymentIntentId to set as "Paid"
  await OrderService.placeOrder(userId, addressId, paymentIntent.id);
}

// Helper: Get/Create Customer
async function getOrCreateCustomer(userId) {
  const userEmail = await AuthService.getUserEmail(userId);
  const customers = await stripe.customers.list({ email: userEmail });

  if (customers.data.length > 0) {
    return customers.data[0].id;
  }

  const newCustomer = await stripe.customers.create({
    email: userEmail,
    metadata: { userId: userId },
  });
  return newCustomer.id;
}

exports.confirmAndPlaceOrder = async (userId, paymentIntentId) => {
  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

  if (paymentIntent.metadata.userId !== userId) {
    throw new Error("Payment intent does not belong to this user");
  }

  if (paymentIntent.status === "succeeded") {
    try {
      const addressId = paymentIntent.metadata.addressId;
      const orderId = await OrderService.placeOrder(
        userId,
        addressId,
        paymentIntent.id,
      );
      return {
        status: paymentIntent.status,
        requiresAction: false,
        clientSecret: paymentIntent.client_secret,
        orderId: orderId,
        orderStatus: "Pending",
        message: "Order placed successfully",
      };
    } catch (e) {
      // Check if order already exists (idempotency)
      if (e.message.includes("already exists")) {
        const existing = await OrderService.getOrderByPaymentIntent(
          paymentIntent.id,
        );
        return {
          status: paymentIntent.status,
          requiresAction: false,
          clientSecret: paymentIntent.client_secret,
          orderId: existing.id,
          orderStatus: existing.status,
          message: "Payment already processed",
        };
      }
      throw e;
    }
  } else {
    return {
      status: paymentIntent.status,
      requiresAction: false,
      clientSecret: paymentIntent.client_secret,
      message: "Payment not completed",
    };
  }
};
