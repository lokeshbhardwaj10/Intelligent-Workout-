const { validationResult } = require("express-validator");
const Slot = require("../models/Slot");
const Center = require("../models/Center");
const Booking = require("../models/Booking");
const redisClient = require("../config/redis");

const errorResponse = (res, status, message, errors = []) =>
  res.status(status).json({
    success: false,
    error: message,
    errors,
  });

const parseDate = (value) => {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [year, month, day] = value.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1, day));
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
};

// Get slots by center
exports.getSlotsByCenter = async (req, res) => {
  try {
    const { centerId, date } = req.query;

    if (!centerId || !date) {
      return errorResponse(res, 400, "centerId and date are required");
    }

    const parsedDate = parseDate(date);

    if (!parsedDate) {
      return errorResponse(res, 400, "Invalid date format");
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (parsedDate < today) {
      return errorResponse(res, 400, "Date must be today or in the future");
    }

    const cacheKey = `slots:center:${centerId}:${date}`;

    const cached = await redisClient.get(cacheKey);

    if (cached) {
      res.set("X-Cache", "HIT");
      return res.json({
        success: true,
        data: JSON.parse(cached),
      });
    }

    const utcStartOfDay = new Date(Date.UTC(
      parsedDate.getUTCFullYear(),
      parsedDate.getUTCMonth(),
      parsedDate.getUTCDate()
    ));

    const utcNextDay = new Date(utcStartOfDay);
    utcNextDay.setUTCDate(utcNextDay.getUTCDate() + 1);

    const slots = await Slot.find({
      centerId,
      date: {
        $gte: utcStartOfDay,
        $lt: utcNextDay,
      },
      status: { $in: ["available", "full"] },
    }).sort({ startTime: 1 });

    await redisClient.setEx(cacheKey, 30, JSON.stringify(slots));

    res.set("X-Cache", "MISS");

    return res.json({
      success: true,
      data: slots,
    });
  } catch (err) {
    return errorResponse(res, 500, err.message);
  }
};

// Create single slot
exports.createSlot = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return errorResponse(res, 400, "Validation failed", errors.array());
    }

    const {
      centerId,
      date,
      startTime,
      endTime,
      capacity,
      type,
      basePrice,
    } = req.body;

    const parsedDate = parseDate(date);

    if (!parsedDate) {
      return errorResponse(res, 400, "Invalid date format");
    }

    const center = await Center.findOne({
      _id: centerId,
      isActive: true,
    });

    if (!center) {
      return errorResponse(res, 404, "Center not found or inactive");
    }

    const duplicate = await Slot.findOne({
      centerId,
      date: parsedDate,
      startTime,
    });

    if (duplicate) {
      return errorResponse(
        res,
        409,
        "Duplicate slot exists for this center, date and start time"
      );
    }

    const slot = await Slot.create({
      centerId,
      date: parsedDate,
      startTime,
      endTime,
      capacity,
      type,
      basePrice,
      currentPrice: basePrice,
    });

    await redisClient.del(`slots:center:${centerId}:${date}`);

    return res.status(201).json({
      success: true,
      data: slot,
    });
  } catch (err) {
    return errorResponse(res, 500, err.message);
  }
};

// Create bulk slots
exports.createBulkSlots = async (req, res) => {
  try {
    const { slots } = req.body;

    if (!Array.isArray(slots) || slots.length === 0) {
      return errorResponse(res, 400, "slots array is required");
    }

    const createdSlots = [];
    const cacheKeys = new Set();

    for (const slotData of slots) {
      const {
        centerId,
        date,
        startTime,
        endTime,
        capacity,
        type,
        basePrice,
      } = slotData;

      if (
        !centerId ||
        !date ||
        !startTime ||
        !endTime ||
        !capacity ||
        !type ||
        !basePrice
      ) {
        return errorResponse(
          res,
          400,
          "Each slot must include centerId, date, startTime, endTime, capacity, type and basePrice"
        );
      }

      const parsedDate = parseDate(date);

      if (!parsedDate) {
        return errorResponse(
          res,
          400,
          `Invalid date format for center ${centerId}`
        );
      }

      const center = await Center.findOne({
        _id: centerId,
        isActive: true,
      });

      if (!center) {
        return errorResponse(
          res,
          404,
          `Center not found or inactive for ${centerId}`
        );
      }

      const duplicate = await Slot.findOne({
        centerId,
        date: parsedDate,
        startTime,
      });

      if (duplicate) {
        return errorResponse(
          res,
          409,
          `Duplicate slot exists for ${centerId} on ${date} at ${startTime}`
        );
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

      cacheKeys.add(`slots:center:${centerId}:${date}`);
    }

    const inserted = await Slot.insertMany(createdSlots);

    await Promise.all(
      [...cacheKeys].map((key) => redisClient.del(key))
    );

    return res.status(201).json({
      success: true,
      data: {
        createdCount: inserted.length,
      },
    });
  } catch (err) {
    return errorResponse(res, 500, err.message);
  }
};