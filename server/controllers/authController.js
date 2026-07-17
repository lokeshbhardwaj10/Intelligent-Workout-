const { validationResult } = require('express-validator');
const User = require('../models/User');
const { generateAccessToken } = require('../utils/generateToken');

const buildErrorResponse = (message, errors = []) => ({ success: false, error: message, errors });
const { getRedis } = require('../config/redis');

// In getSlotsByCenter controller:
const redis = getRedis();

// Check cache first
const cacheKey = `slots:center:${centerId}:${date}`;
const cached = redis.get(cacheKey);
if (cached) {
  return res.json({ success: true, data: JSON.parse(cached), cache: 'HIT' });
}

// Cache miss — fetch from DB
const slots = await Slot.find({ centerId, date });

// Store in cache for 30 seconds
await redis.setex(cacheKey, 30, JSON.stringify(slots));

return res.json({ success: true, data: slots, cache: 'MISS' });
exports.register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json(buildErrorResponse('Validation failed', errors.array()));
  }

  const { name, email, password, type, adminSecret } = req.body;
  const normalizedEmail = email.toLowerCase();
  const requestedType = type || 'normal';

  if (requestedType === 'admin') {
    const expectedSecret = process.env.ADMIN_REGISTRATION_SECRET;
    if (!expectedSecret || adminSecret !== expectedSecret) {
      return res.status(403).json(buildErrorResponse('Admin registration is not allowed', []));
    }
  }

  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return res.status(409).json(buildErrorResponse('Email already registered', []));
  }

  const membershipExpiry = requestedType === 'vip' ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) : null;
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash: password,
    type: requestedType,
    membershipExpiry,
  });

  const accessToken = generateAccessToken(user._id.toString(), user.type, user.email);
  const userData = user.toObject();
  delete userData.passwordHash;

  return res.status(201).json({ success: true, data: { user: userData, accessToken } });
};

exports.login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json(buildErrorResponse('Validation failed', errors.array()));
  }

  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });

  if (!user || !user.isActive) {
    return res.status(401).json(buildErrorResponse('Invalid credentials', []));
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return res.status(401).json(buildErrorResponse('Invalid credentials', []));
  }

  const accessToken = generateAccessToken(user._id.toString(), user.type, user.email);
  const userData = user.toObject();
  delete userData.passwordHash;

  return res.json({ success: true, data: { user: userData, accessToken } });
};

exports.getMe = async (req, res) => {
  const user = await User.findById(req.user.userId).select('-passwordHash');
  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found', errors: [] });
  }

  return res.json({ success: true, data: user });
};
