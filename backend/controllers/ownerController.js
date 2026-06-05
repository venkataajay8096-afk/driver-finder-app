const bcrypt = require('bcryptjs');
const Owner = require('../database/Owner');
const Vehicle = require('../database/Vehicle');

// @desc    Register a new owner and their first vehicle
// @route   POST /api/owners
// @access  Public
const registerOwner = async (req, res) => {
  try {
    const {
      name,
      phone,
      email,
      password,
      villageOrCity,
      latitude,
      longitude,
      vehicleName,
      vehicleType,
      registrationNumber,
      condition,
      whenNeeded
    } = req.body;

    // Validate fields
    if (!name || !phone || !email || !password || !villageOrCity) {
      return res.status(400).json({ message: 'Please fill all required owner fields, including location' });
    }

    // Check if owner already exists
    const ownerExists = await Owner.findOne({ email: email.toLowerCase() });
    if (ownerExists) {
      return res.status(400).json({ message: 'An owner with this email already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    let coordinates = [0, 0];
    if (latitude && longitude) {
      coordinates = [parseFloat(longitude), parseFloat(latitude)];
    }

    // Create owner
    const owner = new Owner({
      name,
      phone,
      email: email.toLowerCase(),
      password: hashedPassword,
      villageOrCity,
      location: {
        type: 'Point',
        coordinates
      },
      vehicles: []
    });

    await owner.save();

    // Check if vehicle details are provided during registration
    if (vehicleName && vehicleType && registrationNumber && condition && whenNeeded) {
      // Check if vehicle registration number already exists
      const vehicleExists = await Vehicle.findOne({ registrationNumber });
      if (vehicleExists) {
        // Return success for owner but warning for vehicle
        return res.status(201).json({
          _id: owner._id,
          name: owner.name,
          email: owner.email,
          role: 'owner',
          message: 'Owner created, but vehicle could not be registered because registration number already exists'
        });
      }

      // Create vehicle
      const vehicle = await Vehicle.create({
        vehicleName,
        vehicleType,
        registrationNumber,
        condition,
        whenNeeded,
        ownerId: owner._id,
        assignedDriver: null
      });

      // Update owner's vehicle list
      owner.vehicles.push(vehicle._id);
      await owner.save();
    }

    res.status(201).json({
      _id: owner._id,
      name: owner.name,
      email: owner.email,
      role: 'owner',
      message: 'Owner and initial vehicle registered successfully! Please log in.'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error registering owner' });
  }
};

// Helper to mask phone numbers
const maskPhone = (phone) => {
  if (!phone) return '';
  if (phone.length <= 4) return '****';
  return phone.slice(0, 3) + '*'.repeat(phone.length - 6) + phone.slice(-3);
};

// @desc    Get nearby owners
// @route   GET /api/owners/nearby
// @access  Private (Driver only)
const getNearbyOwners = async (req, res) => {
  try {
    const { latitude, longitude, radius } = req.query;

    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Please provide both latitude and longitude parameters.' });
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    const radiusKm = parseFloat(radius) || 10;
    const maxDistMeters = radiusKm * 1000;

    const owners = await Owner.aggregate([
      {
        $geoNear: {
          near: {
            type: 'Point',
            coordinates: [lon, lat]
          },
          distanceField: 'distance', // returned in meters
          maxDistance: maxDistMeters,
          spherical: true
        }
      },
      {
        $project: {
          password: 0
        }
      }
    ]);

    // Populate owner vehicle details
    await Owner.populate(owners, { path: 'vehicles' });

    // Mask owner phones and format distance
    const results = owners.map(o => {
      o.phone = maskPhone(o.phone);
      o.distance = Number((o.distance / 1000).toFixed(1));
      return o;
    });

    res.json(results);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving nearby owners' });
  }
};

module.exports = {
  registerOwner,
  getNearbyOwners
};
