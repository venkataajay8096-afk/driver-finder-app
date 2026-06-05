const express = require('express');
const router = express.Router();
const { addVehicle, getVehicles, assignDriver } = require('../controllers/vehicleController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/', getVehicles);
router.post('/', protect, authorize('owner'), addVehicle);
router.post('/:id/assign-driver', protect, authorize('owner', 'admin'), assignDriver);

module.exports = router;
