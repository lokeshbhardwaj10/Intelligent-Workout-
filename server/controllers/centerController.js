const { validationResult } = require("express-validator");
const Center = require("../models/Center");
const Slot = require("../models/Slot");
const redisClient = require("../config/redis");

const errorResponse = (res, status, message, errors = []) =>
  res.status(status).json({
    success: false,
    error: message,
    errors,
  });

// Get all centers
exports.getAllCenters = async (req, res) => {
  try {
    const cacheKey = "centers:all";

    const cached = await redisClient.get(cacheKey);

    if (cached) {
      res.set("X-Cache", "HIT");
      return res.json({
        success: true,
        data: JSON.parse(cached),
      });
    }

    const centers = await Center.find({ isActive: true });

    await redisClient.setEx(cacheKey, 300, JSON.stringify(centers));

    res.set("X-Cache", "MISS");

    return res.json({
      success: true,
      data: centers,
    });
  } catch (err) {
    return errorResponse(res, 500, err.message);
  }
};

// Get center by ID
exports.getCenterById = async (req, res) => {
  try {
    const { id } = req.params;

    const cacheKey = `centers:${id}`;

    const cached = await redisClient.get(cacheKey);

    if (cached) {
      res.set("X-Cache", "HIT");
      return res.json({
        success: true,
        data: JSON.parse(cached),
      });
    }

    const center = await Center.findOne({
      _id: id,
      isActive: true,
    });

    if (!center) {
      return errorResponse(res, 404, "Center not found");
    }

    await redisClient.setEx(cacheKey, 300, JSON.stringify(center));

    res.set("X-Cache", "MISS");

    return res.json({
      success: true,
      data: center,
    });
  } catch (err) {
    return errorResponse(res, 500, err.message);
  }
};

// Get slots by center
exports.getSlotsByCenter = async (req, res) => {
  try {
    const { centerId } = req.params;
    const { date } = req.query;

    const cacheKey = `slots:center:${centerId}:${date}`;

    const cached = await redisClient.get(cacheKey);

    if (cached) {
      res.set("X-Cache", "HIT");
      return res.json({
        success: true,
        data: JSON.parse(cached),
      });
    }

    const slots = await Slot.find({
      centerId,
      date,
    });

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

// Create center
exports.createCenter = async (req, res) => {
  try {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return errorResponse(res, 400, "Validation failed", errors.array());
    }

    const {
      name,
      city,
      address,
      facilities,
      totalCapacityPerSlot,
      imageUrl,
    } = req.body;

    const center = await Center.create({
      name,
      city,
      address,
      facilities,
      totalCapacityPerSlot,
      imageUrl,
      createdBy: req.user.userId,
    });

    // Clear cache
    await redisClient.del("centers:all");

    return res.status(201).json({
      success: true,
      data: center,
    });
  } catch (err) {
    return errorResponse(res, 500, err.message);
  }
};