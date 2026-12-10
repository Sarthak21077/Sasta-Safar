const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      unique: true,
      required: true
    },
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      required: true,
      index: true
    },
    traveller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    passengerName: {
      type: String,
      required: [true, 'Passenger full name is required'],
      trim: true
    },
    passengerPhone: {
      type: String,
      required: [true, 'Passenger 10-digit phone number is required'],
      trim: true,
      match: [/^[0-9]{10}$/, 'Phone number must be exactly 10 digits']
    },
    seatsBooked: {
      type: Number,
      required: true,
      min: [1, 'Must book at least 1 seat']
    },
    totalFare: {
      type: Number,
      required: true,
      min: [1, 'Total fare must be positive']
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'],
      default: 'pending',
      index: true
    },
    paymentStatus: {
      type: String,
      enum: ['pending_integration', 'unpaid', 'paid', 'refunded'],
      default: 'pending_integration'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);
