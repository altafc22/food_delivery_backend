const { User, Address } = require("../models");
const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");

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

  // Check/Create default address
  const addresses = await Address.findAll({ where: { userId: user.id } });
  if (addresses.length === 0) {
    await Address.create({
      userId: user.id,
      addressLine1: "1600 Amphitheatre Parkway",
      city: "Mountain View",
      state: "CA",
      zipCode: "94043",
      country: "US",
      latitude: 37.422102,
      longitude: -122.084153,
    });
  }
  return generateToken(user.id);
};

exports.login = async (email, passwordHash, role) => {
  const user = await User.findOne({
    where: { email, passwordHash, role }, // Note: In production use bcrypt compare, but sticking to logic provided
  });
  if (!user) return null;
  return generateToken(user.id);
};
