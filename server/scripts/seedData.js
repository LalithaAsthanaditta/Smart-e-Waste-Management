const mongoose = require('mongoose');
const CollectionCenter = require('../models/CollectionCenter');
const User = require('../models/User');
const Request = require('../models/Request');
require('dotenv').config();

const centersData = [
  {
    name: 'Koramangala E-Waste Hub',
    address: '102, 5th Block, Koramangala, Bangalore, Karnataka - 560095',
    contact: '+91 98765 43210',
    latitude: 12.9352,
    longitude: 77.6245
  },
  {
    name: 'Indiranagar Collection Center',
    address: '45, 100 Feet Road, Indiranagar, Bangalore, Karnataka - 560038',
    contact: '+91 98765 43211',
    latitude: 12.9718,
    longitude: 77.6412
  },
  {
    name: 'Jayanagar Eco-Drop Center',
    address: '88, 3rd Block, Jayanagar, Bangalore, Karnataka - 560011',
    contact: '+91 98765 43212',
    latitude: 12.9298,
    longitude: 77.5824
  },
  {
    name: 'Whitefield Smart Recycle Yard',
    address: '12, ITPL Main Road, Whitefield, Bangalore, Karnataka - 560066',
    contact: '+91 98765 43213',
    latitude: 12.9698,
    longitude: 77.7499
  },
  {
    name: 'Malleshwaram Green Station',
    address: '320, Margosa Road, Malleshwaram, Bangalore, Karnataka - 560003',
    contact: '+91 98765 43214',
    latitude: 12.9962,
    longitude: 77.5714
  }
];

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ewaste', {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log('MongoDB connected for seeding...');

    // 1. Seed Collection Centers
    await CollectionCenter.deleteMany();
    console.log('Old collection centers cleared.');

    const centersToInsert = centersData.map(c => ({
      ...c,
      location: {
        type: 'Point',
        coordinates: [c.longitude, c.latitude] // longitude first
      }
    }));

    await CollectionCenter.insertMany(centersToInsert);
    console.log('Collection centers seeded successfully!');

    // 2. Update existing users with a default geolocation coordinates
    const users = await User.find();
    console.log(`Updating coordinates for ${users.length} existing users...`);
    for (const user of users) {
      if (!user.location || !user.location.coordinates || user.location.coordinates.length === 0) {
        user.location = {
          type: 'Point',
          coordinates: [77.5946, 12.9716] // Bangalore
        };
        await user.save();
      }
    }
    console.log('Users location updated.');

    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedDatabase();
