const mongoose = require('mongoose');

const rideSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    vehicle: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vehicle',
      required: true
    },
    fromDistrict: {
      type: String,
      required: [true, 'Starting district/city is required'],
      trim: true,
      index: true
    },
    toDistrict: {
      type: String,
      required: [true, 'Destination district/city is required'],
      trim: true,
      index: true
    },
    date: {
      type: Date,
      required: [true, 'Travel date is required'],
      index: true
    },
    time: {
      type: String,
      required: [true, 'Departure time is required'],
      trim: true
    },
    distanceKm: {
      type: Number,
      required: [true, 'Travel distance in km is required'],
      min: [1, 'Distance must be at least 1 km'],
      max: [3000, 'Distance cannot exceed 3000 km']
    },
    totalSeats: {
      type: Number,
      required: [true, 'Total seats offered is required'],
      min: [1, 'Must offer at least 1 seat'],
      max: [10, 'Cannot offer more than 10 seats']
    },
    availableSeats: {
      type: Number,
      required: true,
      min: [0, 'Available seats cannot be negative']
    },
    pricePerSeat: {
      type: Number,
      required: [true, 'Price per seat is required'],
      min: [1, 'Price per seat must be at least ₹1']
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'cancelled'],
      default: 'active',
      index: true
    }
  },
  { timestamps: true }
);

rideSchema.index({ fromDistrict: 1, toDistrict: 1, date: 1, status: 1 });

module.exports = mongoose.model('Ride', rideSchema);
