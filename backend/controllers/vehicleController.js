const Vehicle = require('../database/Vehicle');
const Owner = require('../database/Owner');
const Driver = require('../database/Driver');

// @desc    Add a new vehicle
// @route   POST /api/vehicles
// @access  Private (Owner only)
const addVehicle = async (req, res) => {
  try {
    const { vehicleName, vehicleType, registrationNumber, condition, whenNeeded } = req.body;

    if (!vehicleName || !vehicleType || !registrationNumber || !condition || !whenNeeded) {
      return res.status(400).json({ message: 'Please fill all vehicle fields, including schedule requirement (when needed).' });
    }

    // Verify user is an owner
    if (req.user.role !== 'owner') {
      return res.status(403).json({ message: 'Only owners can add vehicles' });
    }

    // Check if vehicle registration number already exists
    const vehicleExists = await Vehicle.findOne({ registrationNumber });
    if (vehicleExists) {
      return res.status(400).json({ message: 'A vehicle with this registration number already exists' });
    }

    // Create vehicle
    const vehicle = await Vehicle.create({
      vehicleName,
      vehicleType,
      registrationNumber,
      condition,
      whenNeeded,
      ownerId: req.user.id,
      assignedDriver: null
    });

    // Add vehicle to owner
    const owner = await Owner.findById(req.user.id);
    if (owner) {
      owner.vehicles.push(vehicle._id);
      await owner.save();
    }

    res.status(201).json(vehicle);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error adding vehicle' });
  }
};

// @desc    Get all vehicles (or filtered by owner)
// @route   GET /api/vehicles
// @access  Public
const getVehicles = async (req, res) => {
  try {
    let query = {};
    
    // If query has owner, or if caller is an owner and we want to auto-filter
    if (req.query.ownerId) {
      query.ownerId = req.query.ownerId;
    }

    const vehicles = await Vehicle.find(query)
      .populate('ownerId', 'name phone email')
      .populate('assignedDriver', 'name phone email profilePhoto isAvailable isVerified experienceYears');

    res.json(vehicles);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving vehicles' });
  }
};

// @desc    Assign a driver to a vehicle (or unassign if driverId is null/empty)
// @route   POST /api/vehicles/:id/assign-driver
// @access  Private (Owner only)
const assignDriver = async (req, res) => {
  try {
    const vehicleId = req.params.id;
    const { driverId } = req.body; // Can be null or driver ID string

    // Find vehicle
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }

    // Check authorization: must be the owner of the vehicle
    if (req.user.role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to assign driver to this vehicle' });
    }
    
    if (req.user.role === 'owner' && vehicle.ownerId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You do not own this vehicle' });
    }

    // CASE 1: Unassigning driver
    if (!driverId) {
      const oldDriverId = vehicle.assignedDriver;
      if (oldDriverId) {
        const oldDriver = await Driver.findById(oldDriverId);
        if (oldDriver) {
          oldDriver.assignedVehicle = null;
          await oldDriver.save();
        }
      }
      vehicle.assignedDriver = null;
      if (!vehicle.whenNeeded) {
        vehicle.whenNeeded = 'Daily';
      }
      await vehicle.save();
      return res.json({ message: 'Driver unassigned successfully', vehicle });
    }

    // CASE 2: Assigning a driver
    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    // Check if driver is verified (optional, but good UX: alert if unverified)
    // We will allow assignment but let the UI display verified status

    // Clear previous assignments for this driver
    const previousVehicle = await Vehicle.findOne({ assignedDriver: driverId });
    if (previousVehicle && previousVehicle._id.toString() !== vehicleId) {
      previousVehicle.assignedDriver = null;
      if (!previousVehicle.whenNeeded) {
        previousVehicle.whenNeeded = 'Daily';
      }
      await previousVehicle.save();
    }

    // If the vehicle already had a different driver, unassign them
    const previousDriverId = vehicle.assignedDriver;
    if (previousDriverId && previousDriverId.toString() !== driverId) {
      const previousDriver = await Driver.findById(previousDriverId);
      if (previousDriver) {
        previousDriver.assignedVehicle = null;
        await previousDriver.save();
      }
    }

    // Create new assignment
    vehicle.assignedDriver = driverId;
    driver.assignedVehicle = vehicleId;

    if (!vehicle.whenNeeded) {
      vehicle.whenNeeded = 'Daily';
    }
    await vehicle.save();
    await driver.save();

    // Populate and return updated vehicle
    const updatedVehicle = await Vehicle.findById(vehicleId)
      .populate('ownerId', 'name phone email')
      .populate('assignedDriver', 'name phone email profilePhoto isAvailable isVerified');

    res.json({
      message: 'Driver assigned successfully',
      vehicle: updatedVehicle
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error assigning driver' });
  }
};

module.exports = {
  addVehicle,
  getVehicles,
  assignDriver
};
