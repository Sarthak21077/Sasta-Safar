const express = require('express');
const router = express.Router();
const { protect, allow } = require('../middleware/auth');
const {
  createComplaint,
  getMyComplaints
} = require('../controllers/complaintController');

router.use(protect, allow('driver', 'traveller'));

router.post('/', createComplaint);
router.get('/my', getMyComplaints);

module.exports = router;
