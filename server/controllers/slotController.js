const { validationResult } = require('express-validator');
const Slot = require('../models/Slot');
const Center = require('../models/Center');
const Booking = require('../models/Booking');
const redisClient = require('../config/redis');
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
const errorResponse = (res, status, message, errors = []) =>
  res.status(status).json({ success: false, error: message, errors });

const parseDate = (value) => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
};

exports.getSlotsByCenter = async (req, res) => {
  const { centerId, date } = req.query;
  if (!centerId || !date) {
    return errorResponse(res, 400, 'centerId and date are required');
  }

  const parsedDate = parseDate(date);
  if (!parsedDate) {
    return errorResponse(res, 400, 'Invalid date format');
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (parsedDate < today) {
    return errorResponse(res, 400, 'Date must be today or in the future');
  }

  const cacheKey = `slots:center:${centerId}:${date}`;
  const cached = await redisClient.get(cacheKey);

  if (cached) {
    return res.json({ success: true, data: JSON.parse(cached) });
  }

  const slots = await Slot.find({
    centerId,
    date: parsedDate,
    status: { $in: ['available', 'full'] },
  }).sort({ startTime: 1 });

  await redisClient.set(cacheKey, JSON.stringify(slots), 'EX', 30);
  return res.json({ success: true, data: slots });
};

exports.createSlot = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(res, 400, 'Validation failed', errors.array());
  }

  const { centerId, date, startTime, endTime, capacity, type, basePrice } = req.body;
  const parsedDate = parseDate(date);
  if (!parsedDate) {
    return errorResponse(res, 400, 'Invalid date format');
  }

  const center = await Center.findOne({ _id: centerId, isActive: true });
  if (!center) {
    return errorResponse(res, 404, 'Center not found or inactive');
  }

  const duplicate = await Slot.findOne({ centerId, date: parsedDate, startTime });
  if (duplicate) {
    return errorResponse(res, 409, 'Duplicate slot exists for this center, date, and startTime');
  }

  const slot = await Slot.create({
    centerId,
    date: parsedDate,
    startTime,
    endTime,
    capacity,
    basePrice,
    currentPrice: basePrice,
    type,
  });

  await redisClient.del(`slots:center:${centerId}:${date}`);
  return res.status(201).json({ success: true, data: slot });
};

exports.createBulkSlots = async (req, res) => {
  const { slots } = req.body;
  if (!Array.isArray(slots) || slots.length === 0) {
    return errorResponse(res, 400, 'slots array is required');
  }

  const createdSlots = [];
  const cacheKeysToInvalidate = new Set();

  for (const slotData of slots) {
    const { centerId, date, startTime, endTime, capacity, type, basePrice } = slotData;
    if (!centerId || !date || !startTime || !endTime || !capacity || !type || !basePrice) {
      return errorResponse(res, 400, 'Each slot must include centerId, date, startTime, endTime, capacity, type, and basePrice');
    }

    const parsedDate = parseDate(date);
    if (!parsedDate) {
      return errorResponse(res, 400, `Invalid date format for slot with centerId ${centerId}`);
    }

    const center = await Center.findOne({ _id: centerId, isActive: true });
    if (!center) {
      return errorResponse(res, 404, `Center not found or inactive for centerId ${centerId}`);
    }

    const duplicate = await Slot.findOne({ centerId, date: parsedDate, startTime });
    if (duplicate) {
      return errorResponse(res, 409, `Duplicate slot exists for centerId ${centerId} on ${date} at ${startTime}`);
    }

    createdSlots.push({
      centerId,
      date: parsedDate,
      startTime,
      endTime,
      capacity,
      type,
      basePrice,
      currentPrice: basePrice,
    });
    cacheKeysToInvalidate.add(`slots:center:${centerId}:${date}`);
  }

  const inserted = await Slot.insertMany(createdSlots);
  await Promise.all(Array.from(cacheKeysToInvalidate).map((key) => redisClient.del(key)));

  return res.status(201).json({ success: true, data: { createdCount: inserted.length } });
};
