const { sendExpiryWarning } = require('./emailService');
const User = require('../models/User');
const Center = require('../models/Center');
const cron = require('node-cron');
const Slot = require('../models/Slot');
const Booking = require('../models/Booking');
const redisClient = require('../config/redis');
const { calculateCurrentPrice, calculateSurgeMultiplier } = require('./surgeService');


// Expiry WARNING — runs every minute, warns 10 minutes before slot
cron.schedule('* * * * *', async () => {
  const now = new Date();
  const tenMinutesFromNow = new Date(now.getTime() + 10 * 60 * 1000);
  const elevenMinutesFromNow = new Date(now.getTime() + 11 * 60 * 1000);

  const bookings = await Booking.find({
    status: 'confirmed',
    checkedIn: false,
    warningSent: { $ne: true }, // don't send twice
  }).populate('userId', 'name email').populate('centerId', 'name address');

  for (const booking of bookings) {
    // Build slot datetime
    const slotDateTime = new Date(
      `${booking.date.toISOString().split('T')[0]}T${booking.slotStartTime}:00Z`
    );

    // If slot starts between 10-11 minutes from now
    if (slotDateTime >= tenMinutesFromNow && slotDateTime < elevenMinutesFromNow) {
      sendExpiryWarning(booking.userId, booking, booking.centerId);
      await Booking.findByIdAndUpdate(booking._id, { warningSent: true });
    }
  }
});




const parseDateTime = (date, timeString) => {
  const isoDate = date.toISOString().split('T')[0];
  return new Date(`${isoDate}T${timeString}:00Z`);
};

const warmRedisCache = async () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const slots = await Slot.find({
    date: { $gte: today, $lt: tomorrow },
  });

  const centers = slots.reduce((acc, slot) => {
    const key = `slots:center:${slot.centerId}:${today.toISOString().split('T')[0]}`;
    if (!acc[key]) acc[key] = [];
    acc[key].push(slot);
    return acc;
  }, {});

  await Promise.all(
    Object.entries(centers).map(([key, value]) =>
      redisClient.set(key, JSON.stringify(value), 'EX', 86400)
    )
  );

  console.log(`Cache warmed for today's slots`);
};

exports.initCronJobs = (io) => {
  cron.schedule('*/5 * * * *', async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const slots = await Slot.find({
      status: 'available',
      date: { $gte: today },
    });

    let updatedCount = 0;
    for (const slot of slots) {
      const occupancyPct = slot.capacity ? (slot.bookedCount / slot.capacity) * 100 : 0;
      const newPrice = calculateCurrentPrice(slot.basePrice, occupancyPct);
      const newMultiplier = calculateSurgeMultiplier(occupancyPct);

      if (newPrice !== slot.currentPrice) {
        slot.currentPrice = newPrice;
        slot.surgeMultiplier = newMultiplier;
        await slot.save();

        io.to(`slot:${slot._id}`).emit('price_update', {
          slotId: slot._id,
          newPrice,
          surgeMultiplier: newMultiplier,
          occupancyPct,
        });

        io.to(`center:${slot.centerId}`).emit('slot_price_changed', {
          slotId: slot._id,
          newPrice,
          surgeMultiplier: newMultiplier,
        });

        updatedCount += 1;
      }
    }

    console.log(`Surge pricing updated for ${updatedCount} slots`);
  });

  cron.schedule('* * * * *', async () => {
    const now = new Date();
    const bookings = await Booking.find({ status: 'confirmed', checkedIn: false });
    let expiredCount = 0;

    for (const booking of bookings) {
      const slotDateTime = parseDateTime(booking.date, booking.slotStartTime);
      if (now - slotDateTime > 15 * 60 * 1000) {
        booking.status = 'expired';
        await booking.save();

        const slot = await Slot.findByIdAndUpdate(
          booking.slotId,
          { $inc: { bookedCount: -1 } },
          { new: true }
        );

        if (slot && slot.status === 'full') {
          slot.status = 'available';
          await slot.save();
        }

        io.to(`center:${booking.centerId}`).emit('slot_available', {
          slotId: booking.slotId,
          message: 'A slot just opened up!',
        });

        expiredCount += 1;
      }
    }

    console.log(`Expired ${expiredCount} bookings`);
  });

  cron.schedule('0 * * * *', async () => {
    const now = new Date();
    const slots = await Slot.find({
      status: { $in: ['available', 'full'] },
    });

    let completedCount = 0;
    for (const slot of slots) {
      const endDateTime = parseDateTime(slot.date, slot.endTime);
      if (endDateTime < now) {
        slot.status = 'completed';
        await slot.save();
        completedCount += 1;
      }
    }

    console.log(`Marked ${completedCount} slots as completed`);
  });

  cron.schedule('0 0 * * *', async () => {
    await warmRedisCache();
  });
};
