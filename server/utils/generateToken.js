const jwt = require('jsonwebtoken');

const generateAccessToken = (userId, userType, email) => {
  return jwt.sign(
    { userId, userType, email }, 
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN }
  );
};

const generateRefreshToken = (userId) => {
  return jwt.sign(
    { userId }, 
    process.env.REFRESH_SECRET,
    { expiresIn: '7d' }
  );
};

module.exports = { generateAccessToken, generateRefreshToken };
