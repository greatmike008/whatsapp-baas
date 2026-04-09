import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  businessId: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
  email: { type: String, required: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['owner', 'staff'] }
});

const User = mongoose.model('User', userSchema);

export default User;
