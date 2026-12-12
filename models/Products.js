import mongoose from 'mongoose';

const productSchema = new mongoose.Schema({
  stripeProductId: { type: String, required: true, unique: true },
  name: String,
});

export default mongoose.model('Product', productSchema);