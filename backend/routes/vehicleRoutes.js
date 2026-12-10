const express = require('express');
const router = express.Router();
const { protect, allow } = require('../middleware/auth');
const {
  getMyVehicles,
  addVehicle,
  updateVehicle,
  deleteVehicle
} = require('../controllers/vehicleController');

router.use(protect, allow('driver'));

router.get('/my', getMyVehicles);
router.post('/', addVehicle);
router.put('/:id', updateVehicle);
router.delete('/:id', deleteVehicle);

module.exports = router;
