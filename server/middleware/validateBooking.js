const Booking = require('../models/Booking');
const Slot = require('../models/Slot');
const { validationResult } = require('express-validator');

const buildError = (status, message) => ({ status, body: { success: false, error: message, errors: [] } });

const validateBooking = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, error: 'Validation failed', errors: errors.array() });
  }

  const { slotId } = req.body;
  const slot = await Slot.findById(slotId);
  if (!slot) {
    return res.status(404).json({ success: false, error: 'Slot not found', errors: [] });
  }

  if (slot.status !== 'available' || slot.bookedCount >= slot.capacity) {
    return res.status(400).json({ success: false, error: 'This slot is fully booked', errors: [] });
  }

  const slotDateTime = new Date(slot.date);
  const [hours, minutes] = slot.startTime.split(':').map(Number);
  slotDateTime.setUTCHours(hours, minutes, 0, 0);

  if (slotDateTime < new Date()) {
    return res.status(400).json({ success: false, error: 'Cannot book a past slot', errors: [] });
  }

  if (slot.type === 'premium' && req.user.userType === 'normal') {
    return res.status(403).json({ success: false, error: 'Premium slots are only available for VIP members', errors: [] });
  }

  if (req.user.userType === 'normal') {
    const dayStart = new Date(slot.date);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(slot.date);
    dayEnd.setHours(23, 59, 59, 999);

    const dailyCount = await Booking.countDocuments({
      userId: req.user.userId,
      centerId: slot.centerId,
      date: { $gte: dayStart, $lte: dayEnd },
      status: 'confirmed',
    });

    if (dailyCount >= 3) {
      return res.status(400).json({ success: false, error: 'Normal users can only book 3 slots per day per center', errors: [] });
    }
  }

  const duplicateBooking = await Booking.findOne({
    userId: req.user.userId,
    slotId,
    status: 'confirmed',
  });

  if (duplicateBooking) {
    return res.status(409).json({ success: false, error: 'You have already booked this slot', errors: [] });
  }

  req.slot = slot;
  next();
};

module.exports = validateBooking;
