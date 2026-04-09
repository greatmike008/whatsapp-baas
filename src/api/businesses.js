import express from 'express';
import Business from '../models/Business.js';
import { requireAuth } from './auth.js';

const router = express.Router();

// GET /api/businesses - List all businesses (for dashboard)
router.get('/', async (req, res) => {
  try {
    const businesses = await Business.find().select('-__v');
    res.json(businesses);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/businesses/me - Update current business (requires auth)
router.put('/me', requireAuth, async (req, res) => {
  try {
    const businessId = req.user.businessId;
    const updates = {};
    const allowed = ['name', 'address', 'openingHours', 'contactEmail', 'emergencyPhone', 'momoNumber', 'whatsappNumber', 'welcomeMessage'];

    for (const field of allowed) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    const business = await Business.findByIdAndUpdate(
      businessId,
      { $set: updates },
      { new: true, runValidators: true }
    ).select('-__v');

    res.json({ message: 'Business updated successfully', business });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// POST /api/businesses - Onboard a new business
router.post('/', async (req, res) => {
  try {
    const { name, ownerPhone, whatsappNumber, welcomeMessage } = req.body;

    const sessionId = `business_${whatsappNumber.slice(-6)}`;

    const business = new Business({
      name,
      ownerPhone,
      whatsappNumber,
      sessionId,
      welcomeMessage: welcomeMessage || `Bienvenue chez ${name} ! 👋`,
      active: true,
      plan: 'basic',
      subscriptionExpiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)
    });

    await business.save();

    console.log(`✅ New business created: ${name} | Session: ${sessionId}`);

    res.status(201).json({
      message: 'Business onboarded successfully',
      business,
      nextStep: 'Scan QR code for WhatsApp number ' + whatsappNumber
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

export default router;
