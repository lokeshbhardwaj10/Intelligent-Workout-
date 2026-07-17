const { validationResult } = require('express-validator');
const Center = require('../models/Center');
const redisClient = require('../config/redis');

const errorResponse = (res, status, message, errors = []) =>
  res.status(status).json({ success: false, error: message, errors });
const { getRedis } = require('../config/redis');

// In getSlotsByCenter controller:
const redis = getRedis();

// Check cache first
const cacheKey = `slots:center:${centerId}:${date}`;
const cached = await redis.get(cacheKey);
if (cached) {
  return res.json({ success: true, data: JSON.parse(cached), cache: 'HIT' });
}

// Cache miss — fetch from DB
const slots = await Slot.find({ centerId, date });

// Store in cache for 30 seconds
await redis.setex(cacheKey, 30, JSON.stringify(slots));

return res.json({ success: true, data: slots, cache: 'MISS' });
exports.getAllCenters = async (req, res) => {
  const cacheKey = 'centers:all';
  const cached = await redisClient.get(cacheKey);

  if (cached) {
    res.set('X-Cache', 'HIT');
    return res.json({ success: true, data: JSON.parse(cached) });
  }

  const centers = await Center.find({ isActive: true });
  await redisClient.set(cacheKey, JSON.stringify(centers), 'EX', 300);
  return res.json({ success: true, data: centers });
};

exports.getCenterById = async (req, res) => {
  const { id } = req.params;
  const cacheKey = `centers:${id}`;
  const cached = await redisClient.get(cacheKey);

  if (cached) {
    return res.json({ success: true, data: JSON.parse(cached) });
  }

  const center = await Center.findOne({ _id: id, isActive: true });
  if (!center) {
    return errorResponse(res, 404, 'Center not found');
  }

  await redisClient.set(cacheKey, JSON.stringify(center), 'EX', 300);
  return res.json({ success: true, data: center });
};

exports.createCenter = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 400, 'Validation failed', errors.array());
  }

  const { name, city, address, facilities, totalCapacityPerSlot, imageUrl } = req.body;

  const center = await Center.create({
    name,
    city,
    address,
    facilities,
    totalCapacityPerSlot,
    imageUrl,
    createdBy: req.user.userId,
  });

  await redisClient.del('centers:all');
  return res.status(201).json({ success: true, data: center });
};
