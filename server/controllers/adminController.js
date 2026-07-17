const mongoose = require('mongoose');
const User = require('../models/User');
const Center = require('../models/Center');
const Slot = require('../models/Slot');
const Booking = require('../models/Booking');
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

const parseDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const buildPagination = (page, limit, total) => ({
  page,
  limit,
  total,
  totalPages: Math.ceil(total / limit),
});

exports.getDashboardStats = async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const totalCenters = await Center.countDocuments({ isActive: true });
  const totalSlots = await Slot.countDocuments({ date: { $gte: today } });
  const totalBookingsToday = await Booking.countDocuments({
    status: 'confirmed',
    createdAt: { $gte: today },
  });

  const revenueAgg = await Booking.aggregate([
    { $match: { status: { $in: ['confirmed', 'completed'] } } },
    { $group: { _id: null, totalRevenue: { $sum: '$pricePaid' } } },
  ]);
  const totalRevenue = revenueAgg[0]?.totalRevenue || 0;

  const expiredBookingsToday = await Booking.countDocuments({
    status: 'expired',
    createdAt: { $gte: today },
  });

  const bookingsByDay = [];
  const revenueByDay = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const nextDate = new Date(date);
    nextDate.setDate(date.getDate() + 1);

    const dayBookings = await Booking.countDocuments({
      createdAt: { $gte: date, $lt: nextDate },
    });
    const revenueResult = await Booking.aggregate([
      { $match: { createdAt: { $gte: date, $lt: nextDate } } },
      { $group: { _id: null, revenue: { $sum: '$pricePaid' } } },
    ]);

    bookingsByDay.push({ date: date.toISOString().split('T')[0], count: dayBookings });
    revenueByDay.push({ date: date.toISOString().split('T')[0], revenue: revenueResult[0]?.revenue || 0 });
  }

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const activeUsers = await Booking.distinct('userId', {
    createdAt: { $gte: weekAgo },
  }).then((users) => users.length);

  const surgeActiveSlots = await Slot.countDocuments({ surgeMultiplier: { $gt: 1.0 } });
  const surgeSlots = await Slot.find({ surgeMultiplier: { $gt: 1.0 }, status: { $in: ['available', 'full'] } })
    .populate('centerId', 'name')
    .sort({ currentPrice: -1 })
    .limit(10);

  const recentBookings = await Booking.find()
    .sort({ createdAt: -1 })
    .limit(10)
    .populate('userId', 'name email')
    .populate('slotId');

  res.json({
    success: true,
    data: {
      totalCenters,
      totalSlots,
      totalBookingsToday,
      totalRevenue,
      activeUsers,
      surgeActiveSlots,
      expiredBookingsToday,
      bookingsByDay,
      revenueByDay,
      surgeSlots: surgeSlots.map((slot) => ({
        _id: slot._id,
        centerName: slot.centerId?.name || 'Center',
        startTime: slot.startTime,
        endTime: slot.endTime,
        currentPrice: slot.currentPrice,
        surgeMultiplier: slot.surgeMultiplier,
        occupancyPct: slot.capacity ? (slot.bookedCount / slot.capacity) * 100 : 0,
      })),
      recentBookings,
    },
  });
};

exports.getCenterAnalytics = async (req, res) => {
  const { centerId } = req.query;
  if (!centerId) {
    return res.status(400).json({ success: false, error: 'centerId is required', errors: [] });
  }

  const center = await Center.findById(centerId);
  if (!center) {
    return res.status(404).json({ success: false, error: 'Center not found', errors: [] });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const bookingsByDay = [];
  const revenueByDay = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    const nextDate = new Date(date);
    nextDate.setDate(date.getDate() + 1);

    const dayBookings = await Booking.countDocuments({
      centerId: mongoose.Types.ObjectId(centerId),
      createdAt: { $gte: date, $lt: nextDate },
    });

    const revenueResult = await Booking.aggregate([
      { $match: { centerId: mongoose.Types.ObjectId(centerId), createdAt: { $gte: date, $lt: nextDate } } },
      { $group: { _id: null, revenue: { $sum: '$pricePaid' } } },
    ]);

    bookingsByDay.push({ date: date.toISOString().split('T')[0], count: dayBookings });
    revenueByDay.push({ date: date.toISOString().split('T')[0], revenue: revenueResult[0]?.revenue || 0 });
  }

  const todaySlots = await Slot.find({ centerId, date: today });
  const occupancyRate = todaySlots.length
    ? todaySlots.reduce((sum, slot) => sum + (slot.capacity ? slot.bookedCount / slot.capacity : 0), 0) / todaySlots.length
    : 0;

  const topSlots = await Booking.aggregate([
    { $match: { centerId: mongoose.Types.ObjectId(centerId) } },
    { $group: { _id: '$slotId', bookingCount: { $sum: 1 } } },
    { $sort: { bookingCount: -1 } },
    { $limit: 3 },
    {
      $lookup: {
        from: 'slots',
        localField: '_id',
        foreignField: '_id',
        as: 'slot',
      },
    },
    { $unwind: '$slot' },
    { $project: { bookingCount: 1, slot: { date: 1, startTime: 1, endTime: 1 } } },
  ]);

  const cancelledCount = await Booking.countDocuments({
    centerId: mongoose.Types.ObjectId(centerId),
    status: 'cancelled',
    createdAt: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
  });

  res.json({
    success: true,
    data: {
      bookingsByDay,
      revenueByDay,
      occupancyRate,
      topSlots,
      cancelledCount,
    },
  });
};

exports.getAllBookings = async (req, res) => {
  const { status, centerId, startDate, endDate, userType, page = 1, limit = 10 } = req.query;
  const filter = {};

  if (status) filter.status = status;
  if (centerId) filter.centerId = centerId;
  if (userType) filter.userType = userType;

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) {
      const parsed = parseDate(startDate);
      if (!parsed) return res.status(400).json({ success: false, error: 'Invalid startDate', errors: [] });
      filter.date.$gte = parsed;
    }
    if (endDate) {
      const parsed = parseDate(endDate);
      if (!parsed) return res.status(400).json({ success: false, error: 'Invalid endDate', errors: [] });
      filter.date.$lte = parsed;
    }
  }

  const pageNumber = Math.max(parseInt(page, 10), 1);
  const pageSize = Math.max(parseInt(limit, 10), 1);
  const total = await Booking.countDocuments(filter);

  const bookings = await Booking.find(filter)
    .populate('userId', 'name email')
    .populate('slotId', 'date startTime centerId')
    .sort({ createdAt: -1 })
    .skip((pageNumber - 1) * pageSize)
    .limit(pageSize);

  res.json({ success: true, data: bookings, pagination: buildPagination(pageNumber, pageSize, total) });
};

exports.getAllUsers = async (req, res) => {
  const { type, isActive, page = 1, limit = 10 } = req.query;
  const filter = {};
  if (type) filter.type = type;
  if (isActive !== undefined) filter.isActive = isActive === 'true';

  const pageNumber = Math.max(parseInt(page, 10), 1);
  const pageSize = Math.max(parseInt(limit, 10), 1);

  const aggregation = [
    { $match: filter },
    {
      $lookup: {
        from: 'bookings',
        localField: '_id',
        foreignField: 'userId',
        as: 'bookings',
      },
    },
    {
      $addFields: {
        bookingCount: { $size: '$bookings' },
      },
    },
    {
      $project: {
        passwordHash: 0,
        bookings: 0,
      },
    },
    { $sort: { createdAt: -1 } },
    { $skip: (pageNumber - 1) * pageSize },
    { $limit: pageSize },
  ];

  const users = await User.aggregate(aggregation);
  const total = await User.countDocuments(filter);

  res.json({ success: true, data: users, pagination: buildPagination(pageNumber, pageSize, total) });
};

exports.upgradeUserToVIP = async (req, res) => {
  const { id } = req.params;
  const membershipExpiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

  const user = await User.findByIdAndUpdate(
    id,
    { type: 'vip', membershipExpiry },
    { new: true, projection: { passwordHash: 0 } }
  );

  if (!user) {
    return res.status(404).json({ success: false, error: 'User not found', errors: [] });
  }

  res.json({ success: true, data: user });
};
