const { User, Address } = require("../models");
const jwt = require("jsonwebtoken");
const axios = require("axios"); // Requires: npm install axios

const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET || "your_secret_key", {
    expiresIn: "10h",
  });
};

exports.register = async (name, email, passwordHash, role) => {
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    authProvider: "email",
  });
  await ensureAddress(user.id);
  return generateToken(user.id);
};

exports.login = async (email, passwordHash, role) => {
  const user = await User.findOne({ where: { email, passwordHash, role } });
  if (!user) return null;
  return generateToken(user.id);
};

exports.getUserEmail = async (userId) => {
  const user = await User.findByPk(userId);
  return user ? user.email : null;
};

exports.validateGoogleToken = async (idToken) => {
  try {
    const res = await axios.get(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`,
    );
    return res.status === 200
      ? { email: res.data.email, name: res.data.name }
      : null;
  } catch (e) {
    return null;
  }
};

exports.validateFacebookToken = async (accessToken) => {
  try {
    const res = await axios.get(
      `https://graph.facebook.com/me?fields=id,name,email&access_token=${accessToken}`,
    );
    return res.status === 200
      ? { email: res.data.email, name: res.data.name }
      : null;
  } catch (e) {
    return null;
  }
};

exports.oauthLoginOrRegister = async (email, name, provider, role) => {
  let user = await User.findOne({ where: { email } });
  if (!user) {
    user = await User.create({ email, name, authProvider: provider, role });
    await ensureAddress(user.id);
  }
  return generateToken(user.id);
};

async function ensureAddress(userId) {
  const count = await Address.count({ where: { userId } });
  if (count === 0) {
    await Address.create({
      userId,
      addressLine1: "1600 Amphitheatre Parkway",
      city: "Mountain View",
      state: "CA",
      zipCode: "94043",
      country: "US",
      latitude: 37.422102,
      longitude: -122.084153,
    });
  }
}
