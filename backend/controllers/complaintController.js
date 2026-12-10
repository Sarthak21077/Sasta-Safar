const Complaint = require('../models/Complaint');

const generateReportCode = () =>
  'REP-' + Math.floor(100000 + Math.random() * 900000);

exports.createComplaint = async (req, res, next) => {
  try {
    const { reportType, category, reference, description, rideId, againstUserId } = req.body;

    if (!category || !reference || !description) {
      return res.status(400).json({ message: 'Category, reference, and detailed description are required.' });
    }

    const complaint = await Complaint.create({
      reportCode: generateReportCode(),
      raisedBy: req.user._id,
      against: againstUserId || null,
      ride: rideId || null,
      reportType: reportType || 'General',
      category: category.trim(),
      reference: reference.trim(),
      description: description.trim(),
      status: 'open'
    });

    res.status(201).json({
      message: `Safety report #${complaint.reportCode} submitted successfully.`,
      complaint
    });
  } catch (err) {
    next(err);
  }
};

exports.getMyComplaints = async (req, res, next) => {
  try {
    const complaints = await Complaint.find({ raisedBy: req.user._id })
      .sort({ createdAt: -1 });
    res.json(complaints);
  } catch (err) {
    next(err);
  }
};
