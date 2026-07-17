const Booking = require('../models/Booking');
const Slot = require('../models/Slot');
const { getIO } = require('../services/socketService');

const buildError = (status, message) => ({ status, body: { success: false, error: message, errors: [] } });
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
exports.createBooking = async (req, res) => {
  const slot = req.slot;

  const updatedSlot = await Slot.findOneAndUpdate(
    { _id: slot._id, bookedCount: { $lt: slot.capacity } },
    { $inc: { bookedCount: 1 } },
    { new: true }
  );

  if (!updatedSlot) {
    return res.status(409).json({ success: false, error: 'Slot just became fully booked, please try another', errors: [] });
  }

  if (updatedSlot.bookedCount >= updatedSlot.capacity && updatedSlot.status !== 'full') {
    updatedSlot.status = 'full';
    await updatedSlot.save();
  }

  const booking = await Booking.create({
    userId: req.user.userId,
    slotId: updatedSlot._id,
    centerId: updatedSlot.centerId,
    date: updatedSlot.date,
    slotStartTime: updatedSlot.startTime,
    slotEndTime: updatedSlot.endTime,
    status: 'confirmed',
    userType: req.user.userType,
    pricePaid: updatedSlot.currentPrice,
  });

  try {
    const slotPayload = { ...updatedSlot.toObject(), slotId: updatedSlot._id.toString() };
    getIO().to(`center:${updatedSlot.centerId}`).emit('slot_updated', slotPayload);
    getIO().to(`slot:${updatedSlot._id}`).emit('slot_updated', slotPayload);
  } catch (error) {
    console.warn('Socket emit failed:', error.message);
  }

  return res.status(201).json({ success: true, data: booking });
};

exports.getUserBookings = async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const filter = { userId: req.user.userId };

  if (status) {
    filter.status = status;
  }

  const pageNumber = Math.max(parseInt(page, 10), 1);
  const pageSize = Math.max(parseInt(limit, 10), 1);

  const bookings = await Booking.find(filter)
    .populate('slotId centerId')
    .sort({ createdAt: -1 })
    .skip((pageNumber - 1) * pageSize)
    .limit(pageSize);

  return res.json({ success: true, data: bookings });
};

exports.cancelBooking = async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking || booking.userId.toString() !== req.user.userId) {
    return res.status(404).json({ success: false, error: 'Booking not found', errors: [] });
  }

  if (booking.status !== 'confirmed') {
    return res.status(400).json({ success: false, error: 'Booking cannot be cancelled', errors: [] });
  }

  const slotDateTime = new Date(`${booking.date.toISOString().split('T')[0]}T${booking.slotStartTime}:00Z`);
  const twoHoursFromNow = new Date(Date.now() + 2 * 60 * 60 * 1000);
  if (slotDateTime <= twoHoursFromNow) {
    return res.status(400).json({ success: false, error: 'Cannot cancel booking within 2 hours of slot start time', errors: [] });
  }

  booking.status = 'cancelled';
  await booking.save();

  const slot = await Slot.findById(booking.slotId);
  if (slot) {
    slot.bookedCount = Math.max(0, slot.bookedCount - 1);
    if (slot.status === 'full') {
      slot.status = 'available';
    }
    await slot.save();

    try {
      const slotPayload = { ...slot.toObject(), slotId: slot._id.toString() };
      getIO().to(`center:${slot.centerId}`).emit('slot_updated', slotPayload);
      getIO().to(`slot:${slot._id}`).emit('slot_updated', slotPayload);
    } catch (error) {
      console.warn('Socket emit failed:', error.message);
    }
  }

  return res.json({ success: true, data: booking });
};
