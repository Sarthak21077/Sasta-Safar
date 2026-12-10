const express = require('express');
const router = express.Router();
const { protect, allow } = require('../middleware/auth');
const {
  searchRides,
  getRideById,
  getMyRides,
  createRide,
  updateRide,
  completeRide,
  deleteRide
} = require('../controllers/rideController');

router.get('/search', searchRides);
router.get('/my', protect, allow('driver'), getMyRides);
router.get('/:id', getRideById);

router.post('/', protect, allow('driver'), createRide);
router.put('/:id', protect, allow('driver'), updateRide);
router.patch('/:id/complete', protect, allow('driver'), completeRide);
router.delete('/:id', protect, allow('driver'), deleteRide);

module.exports = router;
