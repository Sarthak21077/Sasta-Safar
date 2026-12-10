const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const Notification = require('../models/Notification');

const isRazorpayConfigured = () =>
  Boolean(process.env.RZP_KEY_ID && process.env.RZP_KEY_SECRET);

const generateBookingCode = () =>
  'BK' + Math.floor(100000 + Math.random() * 900000);

exports.createBooking = async (req, res, next) => {
  try {
    const { rideId, seatsBooked, passengerName, passengerPhone } = req.body;
    const seats = Number(seatsBooked);

    if (!rideId) {
      return res.status(400).json({ message: 'Ride ID is required.' });
    }
    if (!Number.isInteger(seats) || seats < 1) {
      return res.status(400).json({ message: 'Please select at least 1 seat to book.' });
    }

    const finalName = (passengerName || req.user.name || '').trim();
    const finalPhone = (passengerPhone || req.user.phone || '').trim();

    if (!finalName) {
      return res.status(400).json({ message: 'Passenger full name is required.' });
    }
    if (!/^[0-9]{10}$/.test(finalPhone)) {
      return res.status(400).json({ message: 'Please enter a valid 10-digit contact number.' });
    }

    const existingRide = await Ride.findById(rideId);
    if (!existingRide) {
      return res.status(404).json({ message: 'Ride not found.' });
    }
    if (existingRide.driver.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot book seats on your own posted ride.' });
    }
    if (existingRide.status !== 'active') {
      return res.status(400).json({ message: 'This ride is no longer active.' });
    }

    // Atomic seat decrement prevents race conditions where two users book the last seat
    const updatedRide = await Ride.findOneAndUpdate(
      { _id: rideId, status: 'active', availableSeats: { $gte: seats } },
      { $inc: { availableSeats: -seats } },
      { new: true }
    ).populate('driver', 'name phone');

    if (!updatedRide) {
      return res.status(400).json({
        message: 'Not enough seats available on this ride. Another traveller may have just booked them.'
      });
    }

    const totalFare = seats * updatedRide.pricePerSeat;
    let booking;
    try {
      booking = await Booking.create({
        bookingCode: generateBookingCode(),
        ride: updatedRide._id,
        traveller: req.user._id,
        passengerName: finalName,
        passengerPhone: finalPhone,
        seatsBooked: seats,
        totalFare,
        status: 'pending',
        paymentStatus: isRazorpayConfigured() ? 'unpaid' : 'pending_integration'
      });
    } catch (createErr) {
      // Roll back seat decrement if booking document creation fails
      await Ride.findByIdAndUpdate(rideId, { $inc: { availableSeats: seats } });
      throw createErr;
    }

    // Create notifications for both traveller and driver
    await Notification.create([
      {
        user: req.user._id,
        booking: booking._id,
        type: 'info',
        message: `Your seat booking request #${booking.bookingCode} (Pending) for ${updatedRide.fromDistrict} to ${updatedRide.toDistrict} has been submitted to driver ${updatedRide.driver.name}.`
      },
      {
        user: updatedRide.driver._id,
        booking: booking._id,
        type: 'info',
        message: `New booking request #${booking.bookingCode} from ${finalName} for ${seats} seat(s) (${updatedRide.fromDistrict} → ${updatedRide.toDistrict}).`
      }
    ]);

    const populatedBooking = await Booking.findById(booking._id)
      .populate({
        path: 'ride',
        populate: [
          { path: 'driver', select: 'name phone avgRating ratingCount' },
          { path: 'vehicle', select: 'company model category vehicleNumber color' }
        ]
      })
      .populate('traveller', 'name email phone avgRating');

    res.status(201).json({
      message: 'Booking request submitted successfully!',
      booking: populatedBooking,
      remainingSeats: updatedRide.availableSeats
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ traveller: req.user._id })
      .populate({
        path: 'ride',
        populate: [
          { path: 'driver', select: 'name phone avgRating ratingCount' },
          { path: 'vehicle', select: 'company model category vehicleNumber color' }
        ]
      })
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    next(err);
  }
};

exports.getDriverBookingRequests = async (req, res, next) => {
  try {
    const driverRides = await Ride.find({ driver: req.user._id }).select('_id');
    const rideIds = driverRides.map((r) => r._id);

    const bookings = await Booking.find({ ride: { $in: rideIds } })
      .populate({
        path: 'ride',
        populate: [
          { path: 'vehicle', select: 'company model category vehicleNumber color' }
        ]
      })
      .populate('traveller', 'name email phone avgRating ratingCount')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (err) {
    next(err);
  }
};

exports.acceptBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('ride');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }
    if (!booking.ride || booking.ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You are not authorised to manage this booking.' });
    }
    if (booking.status === 'confirmed') {
      return res.status(400).json({ message: 'This booking has already been accepted.' });
    }
    if (booking.status !== 'pending') {
      return res.status(400).json({ message: `Only pending bookings can be accepted (current: ${booking.status}).` });
    }

    booking.status = 'confirmed';
    await booking.save();

    await Notification.create({
      user: booking.traveller,
      booking: booking._id,
      type: 'success',
      message: `Congratulations! Your booking #${booking.bookingCode} (${booking.ride.fromDistrict} → ${booking.ride.toDistrict}) has been accepted by the driver.`
    });

    res.json({ message: 'Booking accepted successfully!', booking });
  } catch (err) {
    next(err);
  }
};

exports.rejectBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('ride');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }
    if (!booking.ride || booking.ride.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You are not authorised to manage this booking.' });
    }
    if (booking.status !== 'pending') {
      return res.status(400).json({ message: `Only pending bookings can be rejected (current: ${booking.status}).` });
    }

    booking.status = 'rejected';
    await booking.save();

    // Restore reserved seats atomically
    await Ride.findByIdAndUpdate(booking.ride._id, {
      $inc: { availableSeats: booking.seatsBooked }
    });

    await Notification.create({
      user: booking.traveller,
      booking: booking._id,
      type: 'danger',
      message: `Sorry! Your booking request #${booking.bookingCode} (${booking.ride.fromDistrict} → ${booking.ride.toDistrict}) was rejected by the driver.`
    });

    res.json({ message: 'Booking rejected and seats restored.', booking });
  } catch (err) {
    next(err);
  }
};

exports.cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('ride');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }
    if (booking.traveller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'You are not authorised to cancel this booking.' });
    }
    if (!['pending', 'confirmed'].includes(booking.status)) {
      return res.status(400).json({ message: `Booking cannot be cancelled in ${booking.status} state.` });
    }

    const previousStatus = booking.status;
    booking.status = 'cancelled';
    await booking.save();

    if (booking.ride && booking.ride.status === 'active') {
      await Ride.findByIdAndUpdate(booking.ride._id, {
        $inc: { availableSeats: booking.seatsBooked }
      });
    }

    const routeText = booking.ride
      ? `${booking.ride.fromDistrict} → ${booking.ride.toDistrict}`
      : 'your ride';

    await Notification.create({
      user: req.user._id,
      booking: booking._id,
      type: 'info',
      message: `Your ${previousStatus} booking #${booking.bookingCode} (${routeText}) has been cancelled and ${booking.seatsBooked} seat(s) restored.`
    });

    if (booking.ride && booking.ride.driver) {
      await Notification.create({
        user: booking.ride.driver,
        booking: booking._id,
        type: 'danger',
        message: `${booking.passengerName} cancelled booking #${booking.bookingCode} (${routeText}). ${booking.seatsBooked} seat(s) are now available again.`
      });
    }

    res.json({
      message: 'Booking cancelled and seats restored.',
      booking
    });
  } catch (err) {
    next(err);
  }
};
