const express = require('express');
const router = express.Router();
const { registerOwner, getNearbyOwners } = require('../controllers/ownerController');
const { protect } = require('../middleware/authMiddleware');

router.post('/', registerOwner);
router.get('/nearby', protect, getNearbyOwners);

module.exports = router;
