const mongoose = require('mongoose');

const vehicleSchema = new mongoose.Schema(
  {
    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    company: {
      type: String,
      required: [true, 'Car company is required'],
      trim: true
    },
    model: {
      type: String,
      required: [true, 'Car model is required'],
      trim: true
    },
    category: {
      type: String,
      enum: [
        'Hatchback',
        'Sedan',
        'Compact SUV',
        'SUV',
        'MPV',
        'Premium SUV',
        'Electric Vehicle'
      ],
      default: 'Hatchback'
    },
    vehicleNumber: {
      type: String,
      required: [true, 'Vehicle registration number is required'],
      unique: true,
      uppercase: true,
      trim: true
    },
    color: {
      type: String,
      trim: true,
      default: ''
    },
    seatingCapacity: {
      type: Number,
      required: true,
      min: [2, 'Seating capacity must be at least 2'],
      max: [12, 'Seating capacity cannot exceed 12'],
      default: 5
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
