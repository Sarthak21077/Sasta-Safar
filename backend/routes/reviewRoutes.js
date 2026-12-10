const express = require('express');
const router = express.Router();
const { protect, allow } = require('../middleware/auth');
const {
  createReview,
  getUserReviews,
  getMyGivenReviews
} = require('../controllers/reviewController');

router.post('/', protect, allow('driver', 'traveller'), createReview);
router.get('/my', protect, getMyGivenReviews);
router.get('/user/:userId', getUserReviews);

module.exports = router;
