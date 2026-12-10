const express = require('express');
const router = express.Router();
const { protect, allow } = require('../middleware/auth');
const {
  getGatewayStatus,
  createOrder,
  verifyPayment,
  getMyPayments
} = require('../controllers/paymentController');

router.get('/status', getGatewayStatus);
router.post('/order', protect, allow('traveller'), createOrder);
router.post('/verify', protect, allow('traveller'), verifyPayment);
router.get('/my', protect, getMyPayments);

module.exports = router;
