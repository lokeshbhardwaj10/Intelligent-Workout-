const express = require('express');
const {
  getDashboardStats,
  getCenterAnalytics,
  getAllBookings,
  getAllUsers,
  upgradeUserToVIP,
} = require('../controllers/adminController');
const authenticate = require('../middleware/authenticate');
const checkAdmin = require('../middleware/checkAdmin');

const router = express.Router();

router.get('/dashboard', authenticate, checkAdmin, getDashboardStats);
router.get('/analytics/center', authenticate, checkAdmin, getCenterAnalytics);
router.get('/bookings', authenticate, checkAdmin, getAllBookings);
router.get('/users', authenticate, checkAdmin, getAllUsers);
router.patch('/users/:id/upgrade-vip', authenticate, checkAdmin, upgradeUserToVIP);

module.exports = router;
