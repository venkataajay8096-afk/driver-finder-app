const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please enter a name']
  },
  phone: {
    type: String,
    required: [true, 'Please enter a phone number']
  },
  email: {
    type: String,
    required: [true, 'Please enter an email'],
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: [true, 'Please enter a password']
  },
  profilePhoto: {
    type: String,
    default: ''
  },
  licenseNumber: {
    type: String,
    required: [true, 'Please enter a license number']
  },
  licenseExpiry: {
    type: Date,
    required: [true, 'Please enter a license expiry date']
  },
  experienceYears: {
    type: Number,
    required: [true, 'Please enter years of experience']
  },
  dailyRate: {
    type: Number,
    required: [true, 'Please enter daily rate/charge']
  },
  villageOrCity: {
    type: String,
    required: [true, 'Please enter village or city name']
  },
  averageRating: {
    type: Number,
    default: 0
  },
  ratingsCount: {
    type: Number,
    default: 0
  },
  vehicleTypes: {
    type: [String],
    default: []
  },
  licenseProofFile: {
    type: String,
    default: ''
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  assignedVehicle: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vehicle',
    default: null
  },
  role: {
    type: String,
    default: 'driver'
  },
  location: {
    type: {
      type: String,
      enum: ['Point'],
      default: 'Point'
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      default: [0, 0]
    }
  }
}, {
  timestamps: true
});

driverSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Driver', driverSchema);
