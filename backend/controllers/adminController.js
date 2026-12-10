const User = require('../models/User');
const Ride = require('../models/Ride');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Complaint = require('../models/Complaint');

exports.getStats = async (req, res, next) => {
  try {
    const [usersCount, ridesCount, bookingsCount, paymentsCount, openComplaintsCount] =
      await Promise.all([
        User.countDocuments(),
        Ride.countDocuments(),
        Booking.countDocuments(),
        Payment.countDocuments(),
        Complaint.countDocuments({ status: { $ne: 'resolved' } })
      ]);

    res.json({
      usersCount,
      ridesCount,
      bookingsCount,
      paymentsCount,
      openComplaintsCount
    });
  } catch (err) {
    next(err);
  }
};

exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json(users);
  } catch (err) {
    next(err);
  }
};

exports.toggleBlockUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot block your own admin account.' });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();

    res.json({
      message: `User ${user.name} has been ${user.isBlocked ? 'blocked' : 'unblocked'}.`,
      user
    });
  } catch (err) {
    next(err);
  }
};

exports.getAllRides = async (req, res, next) => {
  try {
    const rides = await Ride.find()
      .populate('driver', 'name email phone')
      .populate('vehicle', 'company model vehicleNumber category')
      .sort({ createdAt: -1 });
    res.json(rides);
  } catch (err) {
    next(err);
  }
};

exports.getAllBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find()
      .populate('traveller', 'name email phone')
      .populate({
        path: 'ride',
        select: 'fromDistrict toDistrict date time pricePerSeat status',
        populate: { path: 'driver', select: 'name phone' }
      })
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (err) {
    next(err);
  }
};

exports.getAllPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find()
      .populate('user', 'name email')
      .populate('booking', 'bookingCode totalFare')
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (err) {
    next(err);
  }
};

exports.getAllComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find()
      .populate('raisedBy', 'name email phone role')
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    next(err);
  }
};

exports.updateComplaintStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!['open', 'under-review', 'resolved'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status. Must be open, under-review, or resolved.' });
    }

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    ).populate('raisedBy', 'name email phone role');

    if (!complaint) {
      return res.status(404).json({ message: 'Complaint not found.' });
    }

    res.json({ message: 'Complaint status updated.', complaint });
  } catch (err) {
    next(err);
  }
};
