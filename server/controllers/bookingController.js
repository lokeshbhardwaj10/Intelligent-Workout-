const { sendBookingConfirmation, sendBookingCancellation } = require('../services/emailService');
const User = require('../models/User');
const Center = require('../models/Center');

const Booking = require("../models/Booking");
const Slot = require("../models/Slot");
const redisClient = require("../config/redis");
const { getIO } = require("../services/socketService");

const buildError = (status, message) => ({
  status,
  body: {
    success: false,
    error: message,
    errors: [],
  },
});

exports.createBooking = async (req, res) => {
  try {
    const slot = req.slot;

    const updatedSlot = await Slot.findOneAndUpdate(
      {
        _id: slot._id,
        bookedCount: { $lt: slot.capacity },
      },
      {
        $inc: { bookedCount: 1 },
      },
      {
        new: true,
      }
    );

    if (!updatedSlot) {
      return res.status(409).json({
        success: false,
        error: "Slot just became fully booked, please try another",
        errors: [],
      });
    }

    if (
      updatedSlot.bookedCount >= updatedSlot.capacity &&
      updatedSlot.status !== "full"
    ) {
      updatedSlot.status = "full";
      await updatedSlot.save();
    }

    const booking = await Booking.create({
      userId: req.user.userId,
      slotId: updatedSlot._id,
      centerId: updatedSlot.centerId,
      date: updatedSlot.date,
      slotStartTime: updatedSlot.startTime,
      slotEndTime: updatedSlot.endTime,
      status: "confirmed",
      userType: req.user.userType,
      pricePaid: updatedSlot.currentPrice,
    });

    const slotDate = updatedSlot.date.toISOString().split('T')[0];
    await redisClient.del(
      `slots:center:${updatedSlot.centerId}:${slotDate}`
    );

    // Invalidate user's booking cache
    const pattern = `user:bookings:${req.user.userId}`;
    const keys = await redisClient.keys(`${pattern}*`);
    if (keys.length) {
      await redisClient.del(keys);
    }

    try {
      const slotPayload = {
        ...updatedSlot.toObject(),
        slotId: updatedSlot._id.toString(),
      };

      getIO()
        .to(`center:${updatedSlot.centerId}`)
        .emit("slot_updated", slotPayload);

      getIO()
        .to(`slot:${updatedSlot._id}`)
        .emit("slot_updated", slotPayload);
    } catch (err) {
      console.warn("Socket emit failed:", err.message);
    }

    // Send confirmation email (non-blocking)
    const [user, center] = await Promise.all([
      User.findById(req.user.userId).select('name email'),
      Center.findById(updatedSlot.centerId).select('name address'),
    ]);
    sendBookingConfirmation(user, booking, center);

    return res.status(201).json({
      success: true,
      data: booking,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message,
      errors: [],
    });
  }
};

exports.getUserBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const cacheKey = `user:bookings:${req.user.userId}:${status || "all"}:${page}:${limit}`;

    const cached = await redisClient.get(cacheKey);

    if (cached) {
      res.set("X-Cache", "HIT");

      return res.json({
        success: true,
        data: JSON.parse(cached),
      });
    }

    const filter = {
      userId: req.user.userId,
    };

    if (status) {
      filter.status = status;
    }

    const pageNumber = Math.max(parseInt(page, 10), 1);
    const pageSize = Math.max(parseInt(limit, 10), 1);

    const bookings = await Booking.find(filter)
      .populate("slotId centerId")
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize);

    await redisClient.setEx(
      cacheKey,
      60,
      JSON.stringify(bookings)
    );

    res.set("X-Cache", "MISS");

    return res.json({
      success: true,
      data: bookings,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message,
      errors: [],
    });
  }
};
exports.cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking || booking.userId.toString() !== req.user.userId) {
      return res.status(404).json({
        success: false,
        error: "Booking not found",
        errors: [],
      });
    }

    if (booking.status !== "confirmed") {
      return res.status(400).json({
        success: false,
        error: "Booking cannot be cancelled",
        errors: [],
      });
    }

    const slotDateTime = new Date(booking.date);
    const [hours, minutes] = booking.slotStartTime.split(':').map(Number);
    slotDateTime.setUTCHours(hours, minutes, 0, 0);

    const twoHoursFromNow = new Date(
      Date.now() + 2 * 60 * 60 * 1000
    );

    if (slotDateTime <= twoHoursFromNow) {
      return res.status(400).json({
        success: false,
        error: "Cannot cancel booking within 2 hours of slot start time",
        errors: [],
      });
    }

    booking.status = "cancelled";
    await booking.save();

    // Send cancellation email (non-blocking)
    const [user, center] = await Promise.all([
      User.findById(req.user.userId).select('name email'),
      Center.findById(booking.centerId).select('name address'),
    ]);
    sendBookingCancellation(user, booking, center);

    // Invalidate cached booking lists for this user
    const pattern = `user:bookings:${req.user.userId}`;
    const keys = await redisClient.keys(`${pattern}*`);

    if (keys.length > 0) {
      await redisClient.del(keys);
    }

    const slot = await Slot.findById(booking.slotId);

    if (slot) {
      slot.bookedCount = Math.max(0, slot.bookedCount - 1);

      if (slot.status === "full") {
        slot.status = "available";
      }

      await slot.save();

      // Invalidate slot cache
      const slotDate = slot.date.toISOString().split("T")[0];
      await redisClient.del(
        `slots:center:${slot.centerId}:${slotDate}`
      );

      try {
        const slotPayload = {
          ...slot.toObject(),
          slotId: slot._id.toString(),
        };

        getIO()
          .to(`center:${slot.centerId}`)
          .emit("slot_updated", slotPayload);

        getIO()
          .to(`slot:${slot._id}`)
          .emit("slot_updated", slotPayload);
      } catch (err) {
        console.warn("Socket emit failed:", err.message);
      }
    }

    return res.json({
      success: true,
      data: booking,
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      error: err.message,
      errors: [],
    });
  }
};