import mongoose from 'mongoose';

const conversationSessionSchema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  customerPhone: { type: String, required: true },
  step: { type: String },
  cart: [{
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
    name: String,
    price: Number,
    quantity: Number
  }],
  customerName: { type: String },
  address: { type: String },
  updatedAt: { type: Date, default: Date.now }
});

const ConversationSession = mongoose.model('ConversationSession', conversationSessionSchema);

export default ConversationSession;
