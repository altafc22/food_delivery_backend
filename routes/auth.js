const express = require("express");
const router = express.Router();
const AuthService = require("../services/AuthService");

router.post("/signup", async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) {
    return res.status(400).send("Missing required fields");
  }
  try {
    const token = await AuthService.register(
      name,
      email,
      password,
      role || "customer",
    );
    res.json({ token });
  } catch (e) {
    res.status(500).send(e.message);
  }
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).send("Email/Password required");

  const packageName = req.headers["x-package-name"];
  let userType = "customer";
  if (packageName === "com.codewithfk.foodhub.restaurant") userType = "owner";
  else if (packageName === "com.codewithfk.foodhub.rider") userType = "rider";

  // The Ktor code uses roles stored in DB as uppercase usually, mapped from enum
  const token = await AuthService.login(email, password, userType);
  if (token) res.json({ token });
  else res.status(401).send("Invalid credentials");
});

router.post("/oauth", async (req, res) => {
  const { provider, token, type } = req.body;
  if (!provider || !token) return res.status(400).send("Invalid request");

  let userInfo = null;
  if (provider.toLowerCase() === "google") {
    userInfo = await AuthService.validateGoogleToken(token);
  } else if (provider.toLowerCase() === "facebook") {
    userInfo = await AuthService.validateFacebookToken(token);
  }

  if (userInfo) {
    const jwt = await AuthService.oauthLoginOrRegister(
      userInfo.email,
      userInfo.name,
      provider,
      type || "customer",
    );
    res.json({ token: jwt });
  } else {
    res.status(401).send("Invalid OAuth Token");
  }
});

module.exports = router;
