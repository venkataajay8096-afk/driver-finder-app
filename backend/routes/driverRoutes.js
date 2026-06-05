const express = require('express');
const router = express.Router();
const {
  registerDriver,
  getDrivers,
  getDriverById,
  toggleAvailability,
  getNearbyDrivers
} = require('../controllers/driverController');
const { protect } = require('../middleware/authMiddleware');
const { driverUploads } = require('../middleware/uploadMiddleware');

router.post('/', driverUploads, registerDriver);
router.get('/', getDrivers);
router.get('/nearby', getNearbyDrivers);
router.get('/:id', getDriverById);
router.patch('/:id/availability', protect, toggleAvailability);

module.exports = router;
