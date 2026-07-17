const express = require('express');
const { body } = require('express-validator');
const { getSlotsByCenter, createSlot, createBulkSlots } = require('../controllers/slotController');
const authenticate = require('../middleware/authenticate');
const checkAdmin = require('../middleware/checkAdmin');

const router = express.Router();

router.get('/', getSlotsByCenter);
router.post(
  '/',
  authenticate,
  checkAdmin,
  [
    body('centerId').notEmpty().withMessage('centerId is required'),
    body('date').notEmpty().withMessage('date is required'),
    body('startTime').notEmpty().withMessage('startTime is required'),
    body('endTime').notEmpty().withMessage('endTime is required'),
    body('capacity').isNumeric().withMessage('capacity is required'),
    body('type').isIn(['normal', 'premium']).withMessage('type must be normal or premium'),
    body('basePrice').isNumeric().withMessage('basePrice is required'),
  ],
  createSlot
);
router.post('/bulk', authenticate, checkAdmin, createBulkSlots);

module.exports = router;
