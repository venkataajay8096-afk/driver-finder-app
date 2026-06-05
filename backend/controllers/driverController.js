const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const Driver = require('../database/Driver');

// Helper to mask phone numbers
const maskPhone = (phone) => {
  if (!phone) return '';
  if (phone.length <= 4) return '****';
  return phone.slice(0, 3) + '*'.repeat(phone.length - 6) + phone.slice(-3);
};

// Helper to check if current requester is authorized to see the full phone number
const checkPhoneAccess = async (req, driverId) => {
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_driver_management_key_2026');
      
      // Admin gets full access
      if (decoded.role === 'admin') return true;
      
      // Driver themselves get full access
      if (decoded.role === 'driver' && decoded.id === driverId.toString()) return true;
      
      // Owner with an accepted or completed booking gets full access
      if (decoded.role === 'owner') {
        const Booking = require('../database/Booking');
        const booking = await Booking.findOne({
          ownerId: decoded.id,
          driverId: driverId,
          status: { $in: ['accepted', 'completed'] }
        });
        if (booking) return true;
      }
    } catch (error) {
      // Fall through to false if token failed
    }
  }
  return false;
};

// @desc    Register a new driver
// @route   POST /api/drivers
// @access  Public
const registerDriver = async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      password,
      licenseNumber,
      licenseExpiry,
      experienceYears,
      vehicleTypes,
      villageOrCity,
      dailyRate,
      latitude,
      longitude
    } = req.body;

    // Validation checks
    if (!email || !password || !name || !phone || !licenseNumber || !licenseExpiry || !experienceYears || !villageOrCity || !dailyRate) {
      return res.status(400).json({ message: 'Please provide all required fields, including license, location, and rate.' });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if email already exists
    const driverExists = await Driver.findOne({ email: normalizedEmail });
    if (driverExists) {
      return res.status(400).json({ message: 'A driver with this email already exists' });
    }

    // Process files uploaded via Multer
    let profilePhotoPath = '';
    let licenseProofFilePath = '';

    if (req.files) {
      if (req.files.profilePhoto && req.files.profilePhoto[0]) {
        profilePhotoPath = `/uploads/${req.files.profilePhoto[0].filename}`;
      }
      if (req.files.licenseProofFile && req.files.licenseProofFile[0]) {
        licenseProofFilePath = `/uploads/${req.files.licenseProofFile[0].filename}`;
      }
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Parse vehicle types (can be comma-separated or an array)
    let parsedVehicleTypes = [];
    if (vehicleTypes) {
      if (Array.isArray(vehicleTypes)) {
        parsedVehicleTypes = vehicleTypes;
      } else {
        parsedVehicleTypes = vehicleTypes.split(',').map(item => item.trim()).filter(Boolean);
      }
    }

    // Coordinates coordinates check
    let coordinates = [0, 0];
    if (latitude && longitude) {
      coordinates = [parseFloat(longitude), parseFloat(latitude)];
    }

    // Create driver
    const driver = await Driver.create({
      name,
      phone,
      email: normalizedEmail,
      password: hashedPassword,
      profilePhoto: profilePhotoPath,
      licenseNumber,
      licenseExpiry: new Date(licenseExpiry),
      experienceYears: Number(experienceYears),
      dailyRate: Number(dailyRate),
      villageOrCity,
      vehicleTypes: parsedVehicleTypes,
      licenseProofFile: licenseProofFilePath,
      isAvailable: true,
      isVerified: false, // Default is false, admin verifies it
      assignedVehicle: null,
      location: {
        type: 'Point',
        coordinates
      }
    });

    res.status(201).json({
      _id: driver._id,
      name: driver.name,
      email: driver.email,
      role: 'driver',
      message: 'Driver registered successfully. Please log in.'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error registering driver' });
  }
};

// @desc    Get all drivers with filters
// @route   GET /api/drivers
// @access  Public
const getDrivers = async (req, res) => {
  try {
    const { availability, vehicleType, minExperience, search, villageOrCity } = req.query;
    let query = {};

    // Availability filter
    if (availability !== undefined && availability !== '') {
      query.isAvailable = availability === 'true';
    }

    // Vehicle type expertise filter
    if (vehicleType && vehicleType !== '') {
      query.vehicleTypes = { $in: [new RegExp(vehicleType, 'i')] };
    }

    // Experience filter
    if (minExperience && minExperience !== '') {
      query.experienceYears = { $gte: Number(minExperience) };
    }

    // Village/City location filter
    if (villageOrCity && villageOrCity !== '') {
      query.villageOrCity = { $regex: villageOrCity, $options: 'i' };
    }

    // Search term (searches name or email)
    if (search && search !== '') {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const drivers = await Driver.find(query)
      .select('-password')
      .populate('assignedVehicle');

    // Mask phone number on general catalog listing
    const results = drivers.map(d => {
      const driverObj = d.toObject();
      driverObj.phone = maskPhone(driverObj.phone);
      return driverObj;
    });

    res.json(results);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving drivers' });
  }
};

// @desc    Get single driver by ID
// @route   GET /api/drivers/:id
// @access  Public
const getDriverById = async (req, res) => {
  try {
    const driver = await Driver.findById(req.params.id)
      .select('-password')
      .populate('assignedVehicle');

    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    const hasAccess = await checkPhoneAccess(req, driver._id);
    const driverObj = driver.toObject();
    if (!hasAccess) {
      driverObj.phone = maskPhone(driverObj.phone);
    }

    // Populate driver reviews from completed bookings
    const Booking = require('../database/Booking');
    const reviews = await Booking.find({ driverId: driver._id, status: 'completed', review: { $ne: '' } })
      .populate('ownerId', 'name')
      .select('rating review updatedAt');

    driverObj.reviews = reviews;

    res.json(driverObj);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving driver profile' });
  }
};

// @desc    Toggle driver availability
// @route   PATCH /api/drivers/:id/availability
// @access  Private (Only self or Admin)
const toggleAvailability = async (req, res) => {
  try {
    const driver = await Driver.findById(req.params.id);

    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    // Access check: only the driver themselves or an admin can update availability
    if (req.user.role !== 'admin' && req.user.id !== driver._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to toggle this driver availability' });
    }

    // Check if the body contains a specific value, otherwise toggle
    if (req.body.isAvailable !== undefined) {
      driver.isAvailable = req.body.isAvailable;
    } else {
      driver.isAvailable = !driver.isAvailable;
    }

    // Update real-time coordinates if online
    if (driver.isAvailable && req.body.latitude && req.body.longitude) {
      driver.location = {
        type: 'Point',
        coordinates: [parseFloat(req.body.longitude), parseFloat(req.body.latitude)]
      };
    }

    await driver.save();

    res.json({
      _id: driver._id,
      isAvailable: driver.isAvailable,
      location: driver.location,
      message: `Availability updated to ${driver.isAvailable ? 'Available' : 'Unavailable'}`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error updating availability' });
  }
};

// @desc    Get nearby available drivers
// @route   GET /api/drivers/nearby
// @access  Public
const getNearbyDrivers = async (req, res) => {
  try {
    const { latitude, longitude, radius } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Please provide both latitude and longitude parameters.' });
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    const radiusKm = parseFloat(radius) || 10;
    const maxDistMeters = radiusKm * 1000;

    const drivers = await Driver.aggregate([
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [lon, lat]
          },
          distanceField: 'distance', // returns in meters
          maxDistance: maxDistMeters,
          spherical: true,
          query: { isAvailable: true } // only available drivers
        }
      },
      {
        $project: {
          password: 0
        }
      }
    ]);

    // Populate assigned vehicle references
    await Driver.populate(drivers, { path: 'assignedVehicle' });

    // Mask phone numbers and format distance
    const results = drivers.map(d => {
      d.phone = maskPhone(d.phone);
      // convert meters to kilometers
      d.distance = Number((d.distance / 1000).toFixed(1));
      return d;
    });

    res.json(results);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving nearby drivers' });
  }
};

module.exports = {
  registerDriver,
  getDrivers,
  getDriverById,
  toggleAvailability,
  getNearbyDrivers
};
