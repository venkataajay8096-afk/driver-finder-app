const express = require('express');
const router = express.Router();
const { getAdminStats, verifyDriverLicense } = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.get('/stats', protect, authorize('admin'), getAdminStats);
router.patch('/drivers/:id/verify', protect, authorize('admin'), verifyDriverLicense);

module.exports = router;
