const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Driver = require('../database/Driver');
const Owner = require('../database/Owner');

// Helper to generate JWT
const generateToken = (id, role) => {
  return jwt.sign(
    { id, role },
    process.env.JWT_SECRET || 'super_secret_driver_management_key_2026',
    { expiresIn: '30d' }
  );
};

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
const loginUser = async (req, res) => {
  const { email, password, role } = req.body;

  if (!email || !password || !role) {
    return res.status(400).json({ message: 'Please provide email, password, and role' });
  }

  try {
    // 1. Admin login flow
    if (role === 'admin') {
      const adminEmail = process.env.ADMIN_EMAIL || 'admin@driverplatform.com';
      const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
      
      if (email.toLowerCase() === adminEmail.toLowerCase() && password === adminPassword) {
        return res.json({
          _id: 'admin_id',
          name: 'Platform Administrator',
          email: adminEmail,
          role: 'admin',
          token: generateToken('admin_id', 'admin')
        });
      } else {
        return res.status(401).json({ message: 'Invalid admin credentials' });
      }
    }

    // 2. Driver login flow
    if (role === 'driver') {
      const driver = await Driver.findOne({ email: email.toLowerCase() });
      if (driver && (await bcrypt.compare(password, driver.password))) {
        return res.json({
          _id: driver._id,
          name: driver.name,
          email: driver.email,
          role: 'driver',
          isVerified: driver.isVerified,
          isAvailable: driver.isAvailable,
          location: driver.location,
          token: generateToken(driver._id, 'driver')
        });
      } else {
        return res.status(401).json({ message: 'Invalid email or password' });
      }
    }

    // 3. Owner login flow
    if (role === 'owner') {
      const owner = await Owner.findOne({ email: email.toLowerCase() });
      if (owner && (await bcrypt.compare(password, owner.password))) {
        return res.json({
          _id: owner._id,
          name: owner.name,
          email: owner.email,
          role: 'owner',
          location: owner.location,
          token: generateToken(owner._id, 'owner')
        });
      } else {
        return res.status(401).json({ message: 'Invalid email or password' });
      }
    }

    return res.status(400).json({ message: 'Invalid role specified' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = async (req, res) => {
  try {
    if (req.user.role === 'admin') {
      return res.json({
        _id: 'admin_id',
        name: 'Platform Administrator',
        email: process.env.ADMIN_EMAIL || 'admin@driverplatform.com',
        role: 'admin'
      });
    }

    if (req.user.role === 'driver') {
      const driver = await Driver.findById(req.user.id)
        .select('-password')
        .populate('assignedVehicle');
      if (!driver) {
        return res.status(404).json({ message: 'Driver not found' });
      }
      return res.json({
        _id: driver._id,
        name: driver.name,
        email: driver.email,
        phone: driver.phone,
        role: 'driver',
        profilePhoto: driver.profilePhoto,
        licenseNumber: driver.licenseNumber,
        licenseExpiry: driver.licenseExpiry,
        experienceYears: driver.experienceYears,
        dailyRate: driver.dailyRate,
        villageOrCity: driver.villageOrCity,
        averageRating: driver.averageRating,
        ratingsCount: driver.ratingsCount,
        vehicleTypes: driver.vehicleTypes,
        licenseProofFile: driver.licenseProofFile,
        isAvailable: driver.isAvailable,
        isVerified: driver.isVerified,
        assignedVehicle: driver.assignedVehicle,
        location: driver.location
      });
    }

    if (req.user.role === 'owner') {
      const owner = await Owner.findById(req.user.id)
        .select('-password')
        .populate({
          path: 'vehicles',
          populate: { path: 'assignedDriver', select: 'name phone email profilePhoto isAvailable isVerified villageOrCity location' }
        });
      if (!owner) {
        return res.status(404).json({ message: 'Owner not found' });
      }
      return res.json({
        _id: owner._id,
        name: owner.name,
        email: owner.email,
        phone: owner.phone,
        villageOrCity: owner.villageOrCity,
        role: 'owner',
        vehicles: owner.vehicles,
        location: owner.location
      });
    }

    return res.status(400).json({ message: 'Invalid role payload' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { loginUser, getMe };
