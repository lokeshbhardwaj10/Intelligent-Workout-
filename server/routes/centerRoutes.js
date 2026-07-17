const express = require('express');
const { body } = require('express-validator');
const { getAllCenters, getCenterById, createCenter } = require('../controllers/centerController');
const authenticate = require('../middleware/authenticate');
const checkAdmin = require('../middleware/checkAdmin');

const router = express.Router();

router.get('/', getAllCenters);
router.get('/:id', getCenterById);
router.post(
  '/',
  authenticate,
  checkAdmin,
  [
    body('name').notEmpty().withMessage('Name is required'),
    body('city').notEmpty().withMessage('City is required'),
    body('address').notEmpty().withMessage('Address is required'),
    body('totalCapacityPerSlot').isNumeric().withMessage('Total capacity per slot is required'),
  ],
  createCenter
);

module.exports = router;
