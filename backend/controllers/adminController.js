const Driver = require('../database/Driver');
const Vehicle = require('../database/Vehicle');
const Owner = require('../database/Owner');
const Booking = require('../database/Booking');

// @desc    Get admin dashboard stats
// @route   GET /api/admin/stats
// @access  Private (Admin only)
const getAdminStats = async (req, res) => {
  try {
    // 1. Total drivers count
    const totalDrivers = await Driver.countDocuments();

    // 2. Total owners count
    const totalOwners = await Owner.countDocuments();

    // 3. Total booking requests count
    const totalBookings = await Booking.countDocuments();

    // 4. Pending license verifications (unverified drivers list)
    const pendingVerifications = await Driver.find({ isVerified: false }).select('-password');

    res.json({
      totalDrivers,
      totalOwners,
      totalBookings,
      pendingVerificationsCount: pendingVerifications.length,
      pendingVerifications // Send the actual drivers list so admin can verify them in the dashboard
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving admin statistics' });
  }
};

// @desc    Verify a driver's license proof
// @route   PATCH /api/admin/drivers/:id/verify
// @access  Private (Admin only)
const verifyDriverLicense = async (req, res) => {
  try {
    const driver = await Driver.findById(req.params.id);

    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    // Toggle or set verified to true
    driver.isVerified = true;
    await driver.save();

    res.json({
      _id: driver._id,
      isVerified: driver.isVerified,
      message: `Driver ${driver.name}'s license has been successfully verified`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error verifying driver license' });
  }
};

module.exports = {
  getAdminStats,
  verifyDriverLicense
};
