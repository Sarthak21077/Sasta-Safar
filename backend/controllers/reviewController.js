const Review = require('../models/Review');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const User = require('../models/User');

exports.createReview = async (req, res, next) => {
  try {
    const { rideId, toUserId, rating, comment } = req.body;
    const numericRating = Number(rating);

    if (!rideId || !toUserId) {
      return res.status(400).json({ message: 'Ride ID and recipient user ID are required.' });
    }
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }
    if (toUserId === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot rate yourself.' });
    }

    const ride = await Ride.findById(rideId);
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found.' });
    }
    if (ride.status !== 'completed') {
      return res.status(400).json({ message: 'Ratings can only be submitted after the journey is completed.' });
    }

    // Verify both reviewer and target participated in this ride
    const isReviewerDriver = ride.driver.toString() === req.user._id.toString();
    const isTargetDriver = ride.driver.toString() === toUserId;

    if (isReviewerDriver) {
      const targetBooking = await Booking.findOne({
        ride: ride._id,
        traveller: toUserId,
        status: { $in: ['confirmed', 'completed'] }
      });
      if (!targetBooking) {
        return res.status(403).json({ message: 'You can only rate travellers who joined this completed ride.' });
      }
    } else {
      const myBooking = await Booking.findOne({
        ride: ride._id,
        traveller: req.user._id,
        status: { $in: ['confirmed', 'completed'] }
      });
      if (!myBooking || !isTargetDriver) {
        return res.status(403).json({ message: 'You can only rate the driver of a ride you completed.' });
      }
    }

    const existing = await Review.findOne({
      ride: ride._id,
      fromUser: req.user._id,
      toUser: toUserId
    });
    if (existing) {
      return res.status(409).json({ message: 'You have already submitted a review for this journey.' });
    }

    const review = await Review.create({
      ride: ride._id,
      fromUser: req.user._id,
      toUser: toUserId,
      rating: numericRating,
      comment: (comment || '').trim()
    });

    // Recompute average rating for target user
    const allReviews = await Review.find({ toUser: toUserId });
    const count = allReviews.length;
    const avg = count > 0
      ? Math.round((allReviews.reduce((sum, r) => sum + r.rating, 0) / count) * 10) / 10
      : 0;

    await User.findByIdAndUpdate(toUserId, {
      avgRating: avg,
      ratingCount: count
    });

    res.status(201).json({
      message: 'Thank you! Your rating and review have been saved.',
      review,
      updatedRating: { avgRating: avg, ratingCount: count }
    });
  } catch (err) {
    next(err);
  }
};

exports.getUserReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ toUser: req.params.userId })
      .populate('fromUser', 'name role')
      .populate('ride', 'fromDistrict toDistrict date')
      .sort({ createdAt: -1 });
    res.json(reviews);
  } catch (err) {
    next(err);
  }
};

exports.getMyGivenReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ fromUser: req.user._id }).select('ride toUser rating comment');
    res.json(reviews);
  } catch (err) {
    next(err);
  }
};
