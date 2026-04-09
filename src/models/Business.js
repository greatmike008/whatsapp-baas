import mongoose from 'mongoose';

const businessSchema = new mongoose.Schema({
  name: { type: String, required: true },
  ownerPhone: { type: String, required: true },
  whatsappNumber: { type: String, required: true },
  address: { type: String },
  openingHours: { type: String },
  contactEmail: { type: String },
  emergencyPhone: { type: String },
  momoNumber: { type: String },
  sessionId: { type: String },
  welcomeMessage: { type: String },
  active: { type: Boolean, default: true },
  plan: { type: String, enum: ['basic', 'premium'] },
  subscriptionExpiry: { type: Date },
  createdAt: { type: Date, default: Date.now }
});

const Business = mongoose.model('Business', businessSchema);

export default Business;
