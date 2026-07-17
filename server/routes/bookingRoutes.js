const express = require('express');
const { createBooking, getUserBookings, cancelBooking } = require('../controllers/bookingController');
const authenticate = require('../middleware/authenticate');
const validateBooking = require('../middleware/validateBooking');

const router = express.Router();

router.post('/', authenticate, validateBooking, createBooking);
router.get('/my', authenticate, getUserBookings);
router.patch('/:id/cancel', authenticate, cancelBooking);

module.exports = router;
