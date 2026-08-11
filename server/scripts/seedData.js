require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const mongoose = require('mongoose');
const Center = require('../models/Center');
const Slot = require('../models/Slot');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected for seeding');
  } catch (error) {
    console.error('MongoDB connection error:', error.message);
    process.exit(1);
  }
};

const createDate = (daysFromToday) => {
  const date = new Date();
  return new Date(Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() + daysFromToday
  ));
};

const buildSlotTemplates = (centerId, date) => [
  {
    centerId,
    date,
    startTime: '06:00',
    endTime: '07:00',
    capacity: 20,
    type: 'normal',
    basePrice: 300,
    currentPrice: 300,
  },
  {
    centerId,
    date,
    startTime: '08:00',
    endTime: '09:00',
    capacity: 18,
    type: 'premium',
    basePrice: 450,
    currentPrice: 450,
  },
  {
    centerId,
    date,
    startTime: '18:00',
    endTime: '19:00',
    capacity: 22,
    type: 'normal',
    basePrice: 350,
    currentPrice: 350,
  },
  {
    centerId,
    date,
    startTime: '20:00',
    endTime: '21:00',
    capacity: 20,
    type: 'premium',
    basePrice: 500,
    currentPrice: 500,
  },
];

const seedData = async () => {
  await connectDB();

  const centersToCreate = [
    {
      name: 'FitHub Downtown',
      city: 'Bengaluru',
      address: '12, MG Road, Bengaluru',
      facilities: ['Sauna', 'Locker Room', 'Cardio Zone'],
      totalCapacityPerSlot: 20,
      imageUrl: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'PowerHouse Fitness',
      city: 'Hyderabad',
      address: '45, Jubilee Hills, Hyderabad',
      facilities: ['Pool', 'Strength Area', 'Yoga Studio'],
      totalCapacityPerSlot: 25,
      imageUrl: 'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Elite Strength Club',
      city: 'Delhi',
      address: '88, Connaught Place, Delhi',
      facilities: ['CrossFit', 'Recovery Room', 'Personal Training'],
      totalCapacityPerSlot: 22,
      imageUrl: 'https://images.unsplash.com/photo-1571902943202-507ec2618e8f?auto=format&fit=crop&w=800&q=80',
    },
    {
      name: 'Pulse Fitness Studio',
      city: 'Mumbai',
      address: '7, Bandra West, Mumbai',
      facilities: ['HIIT Zone', 'Steam Room', 'Meditation Room'],
      totalCapacityPerSlot: 18,
      imageUrl: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=800&q=80',
    },
  ];

  const createdCenters = [];

  for (const centerData of centersToCreate) {
    let center = await Center.findOne({ name: centerData.name, city: centerData.city });

    if (!center) {
      center = await Center.create(centerData);
      console.log(`Created center: ${center.name}`);
    } else {
      console.log(`Center already exists: ${center.name}`);
    }

    createdCenters.push(center);
  }

  let slotCount = 0;
  const centersForSlots = await Center.find({ isActive: true });

  for (const center of centersForSlots) {
    for (let offset = 0; offset < 7; offset += 1) {
      const date = createDate(offset);
      const slotTemplates = buildSlotTemplates(center._id, date);

      for (const slotData of slotTemplates) {
        const exists = await Slot.findOne({
          centerId: center._id,
          date: slotData.date,
          startTime: slotData.startTime,
        });

        if (!exists) {
          await Slot.create(slotData);
          slotCount += 1;
        }
      }
    }
  }

  console.log(`Seed complete. Centers: ${createdCenters.length}, new slots: ${slotCount}`);
  await mongoose.disconnect();
};

seedData().catch((error) => {
  console.error('Seeding failed:', error);
  mongoose.disconnect();
  process.exit(1);
});
