const mongoose = require('mongoose');

const complaintSchema = new mongoose.Schema(
  {
    reportCode: {
      type: String,
      unique: true,
      required: true
    },
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    against: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    ride: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Ride',
      default: null
    },
    reportType: {
      type: String,
      enum: ['Passenger Report', 'Driver Report', 'General'],
      default: 'General'
    },
    category: {
      type: String,
      required: [true, 'Issue category is required'],
      trim: true
    },
    reference: {
      type: String,
      required: [true, 'Driver/Passenger or Booking reference is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1000, 'Description cannot exceed 1000 characters']
    },
    status: {
      type: String,
      enum: ['open', 'under-review', 'resolved'],
      default: 'open',
      index: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Complaint', complaintSchema);
