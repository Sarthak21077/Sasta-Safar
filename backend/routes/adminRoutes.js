const express = require('express');
const router = express.Router();
const { protect, allow } = require('../middleware/auth');
const {
  getStats,
  getAllUsers,
  toggleBlockUser,
  getAllRides,
  getAllBookings,
  getAllPayments,
  getAllComplaints,
  updateComplaintStatus
} = require('../controllers/adminController');

router.use(protect, allow('admin'));

router.get('/stats', getStats);
router.get('/users', getAllUsers);
router.patch('/users/:id/block', toggleBlockUser);
router.get('/rides', getAllRides);
router.get('/bookings', getAllBookings);
router.get('/payments', getAllPayments);
router.get('/complaints', getAllComplaints);
router.patch('/complaints/:id', updateComplaintStatus);

module.exports = router;
