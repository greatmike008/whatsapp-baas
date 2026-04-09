import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  name: { type: String, required: true },
  order: { type: Number }
});

const Category = mongoose.model('Category', categorySchema);

export default Category;
