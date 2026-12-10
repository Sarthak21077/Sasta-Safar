const Ride = require('../models/Ride');
const Vehicle = require('../models/Vehicle');
const Booking = require('../models/Booking');
const Review = require('../models/Review');
const Notification = require('../models/Notification');
const { calculateCategoryFare } = require('../utils/fareCalculator');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

exports.searchRides = async (req, res, next) => {
  try {
    const { from, to, date, sortBy } = req.query;
    const filter = {
      status: 'active',
      availableSeats: { $gt: 0 }
    };

    if (from && from.trim() !== '') {
      filter.fromDistrict = new RegExp(escapeRegex(from.trim()), 'i');
    }
    if (to && to.trim() !== '') {
      filter.toDistrict = new RegExp(escapeRegex(to.trim()), 'i');
    }
    if (date && date.trim() !== '') {
      const start = new Date(date);
      if (!Number.isNaN(start.getTime())) {
        start.setUTCHours(0, 0, 0, 0);
        const end = new Date(date);
        end.setUTCHours(23, 59, 59, 999);
        filter.date = { $gte: start, $lte: end };
      }
    }

    let sortObj = { date: 1, time: 1 };
    if (sortBy === 'price_asc') sortObj = { pricePerSeat: 1 };
    else if (sortBy === 'price_desc') sortObj = { pricePerSeat: -1 };
    else if (sortBy === 'newest') sortObj = { createdAt: -1 };

    const rides = await Ride.find(filter)
      .populate('driver', 'name phone avgRating ratingCount')
      .populate('vehicle', 'company model category vehicleNumber color seatingCapacity')
      .sort(sortObj);

    res.json(rides);
  } catch (err) {
    next(err);
  }
};

exports.getRideById = async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id)
      .populate('driver', 'name phone avgRating ratingCount')
      .populate('vehicle', 'company model category vehicleNumber color seatingCapacity');

    if (!ride) {
      return res.status(404).json({ message: 'Ride not found.' });
    }

    const driverReviews = await Review.find({ toUser: ride.driver._id })
      .populate('fromUser', 'name')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({ ride, driverReviews });
  } catch (err) {
    next(err);
  }
};

exports.getMyRides = async (req, res, next) => {
  try {
    const rides = await Ride.find({ driver: req.user._id })
      .populate('vehicle', 'company model category vehicleNumber color seatingCapacity')
      .sort({ createdAt: -1 });
    res.json(rides);
  } catch (err) {
    next(err);
  }
};

exports.createRide = async (req, res, next) => {
  try {
    const {
      vehicleId,
      company,
      model,
      category,
      vehicleNumber,
      color,
      seatingCapacity,
      fromDistrict,
      toDistrict,
      date,
      time,
      distanceKm,
      totalSeats,
      pricePerSeat
    } = req.body;

    if (!fromDistrict || !toDistrict || !date || !time) {
      return res.status(400).json({ message: 'From, To, travel date, and departure time are required.' });
    }

    if (fromDistrict.trim().toLowerCase() === toDistrict.trim().toLowerCase()) {
      return res.status(400).json({ message: 'Starting location and destination cannot be the same.' });
    }

    // Validate date is today or future (comparing YYYY-MM-DD strings in UTC)
    const rideDate = new Date(date);
    if (Number.isNaN(rideDate.getTime())) {
      return res.status(400).json({ message: 'Invalid travel date.' });
    }
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const rideDay = new Date(rideDate);
    rideDay.setUTCHours(0, 0, 0, 0);
    if (rideDay < today) {
      return res.status(400).json({ message: 'Travel date cannot be in the past.' });
    }

    const seatsNum = Number(totalSeats);
    if (!Number.isInteger(seatsNum) || seatsNum < 1) {
      return res.status(400).json({ message: 'Available seats must be at least 1.' });
    }

    let vehicleDoc = null;
    if (vehicleId) {
      vehicleDoc = await Vehicle.findOne({ _id: vehicleId, driver: req.user._id });
      if (!vehicleDoc) {
        return res.status(404).json({ message: 'Selected vehicle not found in your profile.' });
      }
    } else {
      if (!company || !model || !vehicleNumber) {
        return res.status(400).json({ message: 'Vehicle company, model, and registration number are required.' });
      }
      const normNo = vehicleNumber.trim().toUpperCase();
      vehicleDoc = await Vehicle.findOne({ vehicleNumber: normNo });
      if (vehicleDoc) {
        if (vehicleDoc.driver.toString() !== req.user._id.toString()) {
          return res.status(409).json({ message: 'This vehicle registration number belongs to another driver.' });
        }
      } else {
        vehicleDoc = await Vehicle.create({
          driver: req.user._id,
          company: company.trim(),
          model: model.trim(),
          category: category || 'Hatchback',
          vehicleNumber: normNo,
          color: (color || '').trim(),
          seatingCapacity: Number(seatingCapacity) || Math.max(5, seatsNum + 1)
        });
      }
    }

    if (seatsNum > vehicleDoc.seatingCapacity) {
      return res.status(400).json({
        message: `Offered seats (${seatsNum}) cannot exceed vehicle capacity (${vehicleDoc.seatingCapacity}).`
      });
    }

    const dist = Number(distanceKm) || 200;
    const computedPrice = pricePerSeat && Number(pricePerSeat) > 0
      ? Math.round(Number(pricePerSeat))
      : calculateCategoryFare(dist, vehicleDoc.category);

    const ride = await Ride.create({
      driver: req.user._id,
      vehicle: vehicleDoc._id,
      fromDistrict: fromDistrict.trim(),
      toDistrict: toDistrict.trim(),
      date: rideDate,
      time: time.trim(),
      distanceKm: dist,
      totalSeats: seatsNum,
      availableSeats: seatsNum,
      pricePerSeat: computedPrice,
      status: 'active'
    });

    const populatedRide = await Ride.findById(ride._id)
      .populate('driver', 'name phone avgRating ratingCount')
      .populate('vehicle', 'company model category vehicleNumber color seatingCapacity');

    res.status(201).json({
      message: 'Ride published successfully!',
      ride: populatedRide
    });
  } catch (err) {
    next(err);
  }
};

exports.updateRide = async (req, res, next) => {
  try {
    const ride = await Ride.findOne({ _id: req.params.id, driver: req.user._id });
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found.' });
    }
    if (ride.status !== 'active') {
      return res.status(400).json({ message: 'Only active rides can be edited.' });
    }

    const { fromDistrict, toDistrict, date, time, totalSeats, pricePerSeat, distanceKm } = req.body;

    if (fromDistrict) ride.fromDistrict = fromDistrict.trim();
    if (toDistrict) ride.toDistrict = toDistrict.trim();
    if (time) ride.time = time.trim();
    if (distanceKm) ride.distanceKm = Number(distanceKm);
    if (pricePerSeat) {
      if (Number(pricePerSeat) < 1) {
        return res.status(400).json({ message: 'Price per seat must be at least ₹1.' });
      }
      ride.pricePerSeat = Number(pricePerSeat);
    }

    if (date) {
      const rideDate = new Date(date);
      if (Number.isNaN(rideDate.getTime())) {
        return res.status(400).json({ message: 'Invalid travel date.' });
      }
      ride.date = rideDate;
    }

    if (totalSeats !== undefined) {
      const newTotal = Number(totalSeats);
      const alreadyReserved = ride.totalSeats - ride.availableSeats;
      if (newTotal < alreadyReserved) {
        return res.status(400).json({
          message: `Cannot reduce total seats below ${alreadyReserved} because ${alreadyReserved} seat(s) are already booked.`
        });
      }
      ride.totalSeats = newTotal;
      ride.availableSeats = newTotal - alreadyReserved;
    }

    await ride.save();
    const updated = await Ride.findById(ride._id)
      .populate('driver', 'name phone avgRating ratingCount')
      .populate('vehicle', 'company model category vehicleNumber color seatingCapacity');

    res.json({ message: 'Ride updated successfully.', ride: updated });
  } catch (err) {
    next(err);
  }
};

exports.completeRide = async (req, res, next) => {
  try {
    const ride = await Ride.findOne({ _id: req.params.id, driver: req.user._id });
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found.' });
    }
    if (ride.status !== 'active') {
      return res.status(400).json({ message: `Ride is already ${ride.status}.` });
    }

    ride.status = 'completed';
    await ride.save();

    // Mark confirmed bookings on this ride as completed so reviews can be submitted
    const confirmedBookings = await Booking.find({ ride: ride._id, status: 'confirmed' });
    await Booking.updateMany(
      { ride: ride._id, status: 'confirmed' },
      { $set: { status: 'completed' } }
    );

    // Cancel any leftover pending bookings on completion
    await Booking.updateMany(
      { ride: ride._id, status: 'pending' },
      { $set: { status: 'cancelled' } }
    );

    // Notify travellers
    for (const b of confirmedBookings) {
      await Notification.create({
        user: b.traveller,
        booking: b._id,
        type: 'success',
        message: `Your trip from ${ride.fromDistrict} to ${ride.toDistrict} is marked completed! You can now rate your driver.`
      });
    }

    res.json({ message: 'Ride marked as completed!', ride });
  } catch (err) {
    next(err);
  }
};

exports.deleteRide = async (req, res, next) => {
  try {
    const ride = await Ride.findOne({ _id: req.params.id, driver: req.user._id });
    if (!ride) {
      return res.status(404).json({ message: 'Ride not found.' });
    }

    const affectedBookings = await Booking.find({
      ride: ride._id,
      status: { $in: ['pending', 'confirmed'] }
    });

    ride.status = 'cancelled';
    ride.availableSeats = 0;
    await ride.save();

    if (affectedBookings.length > 0) {
      await Booking.updateMany(
        { ride: ride._id, status: { $in: ['pending', 'confirmed'] } },
        { $set: { status: 'cancelled' } }
      );

      for (const b of affectedBookings) {
        await Notification.create({
          user: b.traveller,
          booking: b._id,
          type: 'danger',
          message: `The driver cancelled the ride from ${ride.fromDistrict} to ${ride.toDistrict}. Your booking #${b.bookingCode} has been cancelled.`
        });
      }
    }

    res.json({ message: 'Ride cancelled and affected travellers notified.', ride });
  } catch (err) {
    next(err);
  }
};
