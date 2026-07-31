const express = require('express');
const { body, validationResult } = require('express-validator');
const CollectionCenter = require('../models/CollectionCenter');
const { auth, adminAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/centers/nearby - Get collection centers near user location
router.get('/nearby', auth, async (req, res) => {
  try {
    const { latitude, longitude, radius = 10 } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Latitude and longitude are required' });
    }

    const centers = await CollectionCenter.find({
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(longitude), parseFloat(latitude)]
          },
          $maxDistance: parseFloat(radius) * 1000 // radius in meters
        }
      }
    });

    res.json({ centers });
  } catch (error) {
    console.error('Get nearby centers error:', error);
    res.status(500).json({ message: 'Server error searching for nearby centers' });
  }
});

// GET /api/centers - Get all collection centers
router.get('/', auth, async (req, res) => {
  try {
    const centers = await CollectionCenter.find().sort({ name: 1 });
    res.json({ centers });
  } catch (error) {
    console.error('Get all centers error:', error);
    res.status(500).json({ message: 'Server error fetching collection centers' });
  }
});

// POST /api/centers - Add a new collection center (Admin only)
router.post('/', adminAuth, [
  body('name').trim().notEmpty().withMessage('Center name is required'),
  body('address').trim().notEmpty().withMessage('Address is required'),
  body('contact').trim().notEmpty().withMessage('Contact is required'),
  body('latitude').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude is required'),
  body('longitude').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, address, contact, latitude, longitude } = req.body;

    const center = new CollectionCenter({
      name,
      address,
      contact,
      latitude: parseFloat(latitude),
      longitude: parseFloat(longitude),
      location: {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)] // longitude first
      }
    });

    await center.save();

    res.status(201).json({ message: 'Collection center added successfully', center });
  } catch (error) {
    console.error('Create center error:', error);
    res.status(500).json({ message: 'Server error creating collection center' });
  }
});

// DELETE /api/centers/:id - Remove a collection center (Admin only)
router.delete('/:id', adminAuth, async (req, res) => {
  try {
    const center = await CollectionCenter.findByIdAndDelete(req.params.id);
    if (!center) {
      return res.status(404).json({ message: 'Collection center not found' });
    }
    res.json({ message: 'Collection center deleted successfully' });
  } catch (error) {
    console.error('Delete center error:', error);
    res.status(500).json({ message: 'Server error deleting collection center' });
  }
});

module.exports = router;
