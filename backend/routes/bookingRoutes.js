const express = require('express');
const router = express.Router();
const { protect, allow } = require('../middleware/auth');
const {
  createBooking,
  getMyBookings,
  getDriverBookingRequests,
  acceptBooking,
  rejectBooking,
  cancelBooking
} = require('../controllers/bookingController');

router.post('/', protect, allow('traveller'), createBooking);
router.get('/my', protect, allow('traveller'), getMyBookings);
router.patch('/:id/cancel', protect, allow('traveller'), cancelBooking);

router.get('/driver', protect, allow('driver'), getDriverBookingRequests);
router.patch('/:id/accept', protect, allow('driver'), acceptBooking);
router.patch('/:id/reject', protect, allow('driver'), rejectBooking);

module.exports = router;
