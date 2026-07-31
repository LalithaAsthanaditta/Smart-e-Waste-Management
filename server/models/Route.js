const mongoose = require('mongoose');

const routeSchema = new mongoose.Schema({
  optimizedRoute: [{
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Request' },
    deviceName: String,
    address: String,
    latitude: Number,
    longitude: Number,
    sequence: Number
  }],
  totalDistance: {
    type: Number, // in kilometers
    required: true
  },
  estimatedTime: {
    type: String, // e.g., "1 hour 15 mins"
    required: true
  },
  pickups: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Request'
  }],
  assignedPersonnel: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['Pending', 'Completed'],
    default: 'Pending'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Route', routeSchema);
