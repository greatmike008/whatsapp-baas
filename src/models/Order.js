import mongoose from 'mongoose';

const orderSchema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  customerPhone: { type: String, required: true },
  customerName: { type: String },
  address: { type: String },
  items: [{
    name: String,
    price: Number,
    quantity: Number
  }],
  total: { type: Number },
  status: { type: String, enum: ['pending', 'confirmed', 'delivering', 'delivered', 'rejected'], default: 'pending' },
  paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
  paymentRef: { type: String },
  createdAt: { type: Date, default: Date.now }
});

const Order = mongoose.model('Order', orderSchema);

export default Order;
