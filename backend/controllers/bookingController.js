const Booking = require('../database/Booking');
const Driver = require('../database/Driver');
const Vehicle = require('../database/Vehicle');
const Owner = require('../database/Owner');

// Helper to mask phone numbers
const maskPhone = (phone) => {
  if (!phone) return '';
  if (phone.length <= 4) return '****';
  return phone.slice(0, 3) + '*'.repeat(phone.length - 6) + phone.slice(-3);
};

// @desc    Create a new booking request
// @route   POST /api/bookings
// @access  Private (Owner only)
const createBooking = async (req, res) => {
  try {
    const { driverId, vehicleId, date, time, location } = req.body;

    if (!driverId || !vehicleId || !date || !time || !location) {
      return res.status(400).json({ message: 'Please provide all booking fields: driver, vehicle, date, time, and location' });
    }

    if (req.user.role !== 'owner') {
      return res.status(403).json({ message: 'Only vehicle owners can create booking requests' });
    }

    // Verify vehicle ownership
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found' });
    }
    if (vehicle.ownerId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You do not own this vehicle' });
    }

    // Verify driver exists
    const driver = await Driver.findById(driverId);
    if (!driver) {
      return res.status(404).json({ message: 'Driver not found' });
    }
    if (!driver.isAvailable) {
      return res.status(400).json({ message: 'This driver is currently not available' });
    }

    // Create booking
    const booking = await Booking.create({
      ownerId: req.user.id,
      driverId,
      vehicleId,
      date: new Date(date),
      time,
      location,
      status: 'pending'
    });

    res.status(201).json(booking);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error creating booking request' });
  }
};

// @desc    Get bookings queue for current user
// @route   GET /api/bookings
// @access  Private
const getBookings = async (req, res) => {
  try {
    let bookings = [];

    if (req.user.role === 'admin') {
      bookings = await Booking.find()
        .populate('ownerId', 'name email phone villageOrCity')
        .populate('driverId', 'name email phone villageOrCity dailyRate profilePhoto averageRating')
        .populate('vehicleId', 'vehicleName vehicleType registrationNumber whenNeeded')
        .sort({ createdAt: -1 });
      return res.json(bookings);
    }

    if (req.user.role === 'owner') {
      bookings = await Booking.find({ ownerId: req.user.id })
        .populate('driverId', 'name email phone villageOrCity dailyRate profilePhoto averageRating')
        .populate('vehicleId', 'vehicleName vehicleType registrationNumber whenNeeded')
        .sort({ createdAt: -1 });

      // Mask driver phone unless accepted or completed
      const masked = bookings.map(b => {
        const bObj = b.toObject();
        if (bObj.driverId && bObj.status !== 'accepted' && bObj.status !== 'completed') {
          bObj.driverId.phone = maskPhone(bObj.driverId.phone);
        }
        return bObj;
      });
      return res.json(masked);
    }

    if (req.user.role === 'driver') {
      bookings = await Booking.find({ driverId: req.user.id })
        .populate('ownerId', 'name email phone villageOrCity')
        .populate('vehicleId', 'vehicleName vehicleType registrationNumber whenNeeded')
        .sort({ createdAt: -1 });

      // Mask owner phone unless accepted or completed
      const masked = bookings.map(b => {
        const bObj = b.toObject();
        if (bObj.ownerId && bObj.status !== 'accepted' && bObj.status !== 'completed') {
          bObj.ownerId.phone = maskPhone(bObj.ownerId.phone);
        }
        return bObj;
      });
      return res.json(masked);
    }

    res.status(400).json({ message: 'Invalid role payload' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error retrieving bookings' });
  }
};

// @desc    Accept or reject booking request
// @route   PATCH /api/bookings/:id/status
// @access  Private (Driver only)
const updateBookingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Choose accepted or rejected.' });
    }

    if (req.user.role !== 'driver') {
      return res.status(403).json({ message: 'Only drivers can accept or reject booking requests' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking request not found' });
    }

    if (booking.driverId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You are not assigned to this booking request' });
    }

    if (booking.status !== 'pending') {
      return res.status(400).json({ message: `Cannot change status of a booking that is already '${booking.status}'` });
    }

    booking.status = status;
    await booking.save();

    res.json({
      _id: booking._id,
      status: booking.status,
      message: `Booking request has been successfully ${status}`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error updating booking status' });
  }
};

// @desc    Complete and rate a booking trip
// @route   PATCH /api/bookings/:id/rate
// @access  Private (Owner only)
const completeAndRateBooking = async (req, res) => {
  try {
    const { rating, review } = req.body;

    if (!rating) {
      return res.status(400).json({ message: 'Please provide a star rating (1 to 5)' });
    }

    const numRating = Number(rating);
    if (numRating < 1 || numRating > 5) {
      return res.status(400).json({ message: 'Rating must be a whole number between 1 and 5' });
    }

    if (req.user.role !== 'owner') {
      return res.status(403).json({ message: 'Only vehicle owners can complete and rate bookings' });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.ownerId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'You are not authorized to rate this booking' });
    }

    if (booking.status !== 'accepted') {
      return res.status(400).json({ message: 'Only accepted bookings can be marked as completed and rated' });
    }

    booking.status = 'completed';
    booking.rating = numRating;
    booking.review = review || '';
    await booking.save();

    // Re-calculate average driver rating
    const driverId = booking.driverId;
    const completedBookings = await Booking.find({ driverId, status: 'completed', rating: { $ne: null } });
    
    const count = completedBookings.length;
    const sum = completedBookings.reduce((acc, cur) => acc + cur.rating, 0);
    const average = count > 0 ? Number((sum / count).toFixed(1)) : 0;

    await Driver.findByIdAndUpdate(driverId, {
      averageRating: average,
      ratingsCount: count
    });

    res.json({
      _id: booking._id,
      status: booking.status,
      rating: booking.rating,
      review: booking.review,
      message: 'Booking marked as completed. Review submitted successfully!'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error completing and rating booking' });
  }
};

module.exports = {
  createBooking,
  getBookings,
  updateBookingStatus,
  completeAndRateBooking
};
