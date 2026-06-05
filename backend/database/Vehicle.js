const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema({
  vehicleName: {
    type: String,
    required: [true, 'Please enter a vehicle name']
  },
  vehicleType: {
    type: String,
    required: [true, 'Please enter a vehicle type']
  },
  registrationNumber: {
    type: String,
    required: [true, 'Please enter a registration number'],
    unique: true
  },
  condition: {
    type: String,
    required: [true, 'Please enter vehicle condition']
  },
  ownerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Owner',
    required: true
  },
  whenNeeded: {
    type: String,
    enum: ['Daily', 'Weekly', 'One-time Trip'],
    required: [true, 'Please select when you need a driver (Daily, Weekly, One-time Trip)']
  },
  assignedDriver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Driver',
    default: null
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Vehicle', vehicleSchema);
