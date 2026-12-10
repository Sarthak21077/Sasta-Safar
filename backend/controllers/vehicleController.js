const Vehicle = require('../models/Vehicle');
const Ride = require('../models/Ride');

exports.getMyVehicles = async (req, res, next) => {
  try {
    const vehicles = await Vehicle.find({ driver: req.user._id }).sort({ createdAt: -1 });
    res.json(vehicles);
  } catch (err) {
    next(err);
  }
};

exports.addVehicle = async (req, res, next) => {
  try {
    const { company, model, category, vehicleNumber, color, seatingCapacity } = req.body;

    if (!company || !model || !vehicleNumber) {
      return res.status(400).json({ message: 'Car company, model, and vehicle number are required.' });
    }

    const normalizedNumber = vehicleNumber.trim().toUpperCase();
    const existing = await Vehicle.findOne({ vehicleNumber: normalizedNumber });
    if (existing) {
      return res.status(409).json({ message: 'A vehicle with this registration number is already registered.' });
    }

    const vehicle = await Vehicle.create({
      driver: req.user._id,
      company: company.trim(),
      model: model.trim(),
      category: category || 'Hatchback',
      vehicleNumber: normalizedNumber,
      color: (color || '').trim(),
      seatingCapacity: Number(seatingCapacity) || 5
    });

    res.status(201).json({
      message: 'Vehicle added successfully.',
      vehicle
    });
  } catch (err) {
    next(err);
  }
};

exports.updateVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findOne({ _id: req.params.id, driver: req.user._id });
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found.' });
    }

    const { company, model, category, vehicleNumber, color, seatingCapacity } = req.body;
    if (company) vehicle.company = company.trim();
    if (model) vehicle.model = model.trim();
    if (category) vehicle.category = category;
    if (vehicleNumber) vehicle.vehicleNumber = vehicleNumber.trim().toUpperCase();
    if (color !== undefined) vehicle.color = color.trim();
    if (seatingCapacity) vehicle.seatingCapacity = Number(seatingCapacity);

    await vehicle.save();
    res.json({ message: 'Vehicle updated successfully.', vehicle });
  } catch (err) {
    next(err);
  }
};

exports.deleteVehicle = async (req, res, next) => {
  try {
    const vehicle = await Vehicle.findOne({ _id: req.params.id, driver: req.user._id });
    if (!vehicle) {
      return res.status(404).json({ message: 'Vehicle not found.' });
    }

    const activeRide = await Ride.findOne({ vehicle: vehicle._id, status: 'active' });
    if (activeRide) {
      return res.status(400).json({ message: 'Cannot delete a vehicle linked to an active ride.' });
    }

    await vehicle.deleteOne();
    res.json({ message: 'Vehicle deleted successfully.' });
  } catch (err) {
    next(err);
  }
};
