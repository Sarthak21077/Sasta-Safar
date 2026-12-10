const crypto = require('crypto');
const Razorpay = require('razorpay');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');

const isRazorpayConfigured = () =>
  Boolean(process.env.RZP_KEY_ID && process.env.RZP_KEY_SECRET);

const getRazorpayInstance = () => {
  if (!isRazorpayConfigured()) return null;
  return new Razorpay({
    key_id: process.env.RZP_KEY_ID,
    key_secret: process.env.RZP_KEY_SECRET
  });
};

exports.getGatewayStatus = (req, res) => {
  res.json({
    gateway: 'razorpay',
    configured: isRazorpayConfigured(),
    keyId: isRazorpayConfigured() ? process.env.RZP_KEY_ID : null,
    statusLabel: isRazorpayConfigured()
      ? 'Razorpay Configured'
      : 'Pending Integration (Razorpay credentials not configured)'
  });
};

exports.createOrder = async (req, res, next) => {
  try {
    const { bookingId } = req.body;
    if (!bookingId) {
      return res.status(400).json({ message: 'Booking ID is required.' });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found.' });
    }
    if (booking.traveller.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorised for this booking.' });
    }
    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({ message: 'This booking is already paid.' });
    }

    const rzp = getRazorpayInstance();
    if (!rzp) {
      booking.paymentStatus = 'pending_integration';
      await booking.save();
      return res.status(501).json({
        paymentGatewayConfigured: false,
        paymentStatus: 'pending_integration',
        message: 'Razorpay payment gateway credentials are not configured. Payment is marked as Pending Integration.'
      });
    }

    const order = await rzp.orders.create({
      amount: Math.round(booking.totalFare * 100),
      currency: 'INR',
      receipt: booking.bookingCode
    });

    await Payment.create({
      booking: booking._id,
      user: req.user._id,
      gateway: 'razorpay',
      orderId: order.id,
      amount: booking.totalFare,
      currency: 'INR',
      status: 'created'
    });

    res.json({
      paymentGatewayConfigured: true,
      keyId: process.env.RZP_KEY_ID,
      order
    });
  } catch (err) {
    next(err);
  }
};

exports.verifyPayment = async (req, res, next) => {
  try {
    const { orderId, paymentId, signature, bookingId } = req.body;

    if (!isRazorpayConfigured()) {
      return res.status(501).json({
        paymentGatewayConfigured: false,
        message: 'Razorpay payment gateway credentials are not configured.'
      });
    }

    if (!orderId || !paymentId || !signature || !bookingId) {
      return res.status(400).json({ message: 'Missing payment verification details.' });
    }

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RZP_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    if (expectedSignature !== signature) {
      await Payment.findOneAndUpdate({ orderId }, { status: 'failed' });
      return res.status(400).json({ message: 'Payment signature verification failed.' });
    }

    const booking = await Booking.findByIdAndUpdate(
      bookingId,
      { paymentStatus: 'paid' },
      { new: true }
    );

    const payment = await Payment.findOneAndUpdate(
      { orderId },
      { paymentId, signature, status: 'success' },
      { new: true }
    );

    res.json({
      message: 'Payment verified successfully.',
      booking,
      payment
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate('booking', 'bookingCode totalFare status paymentStatus')
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (err) {
    next(err);
  }
};
