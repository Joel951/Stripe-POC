import mongoose from 'mongoose';

const pricePlanSchema = new mongoose.Schema({
  stripePriceId: { type: String, required: true, unique: true },
  nickname: String,
  amount: Number,
  currency: String,
  lookup_key: String,
  description: String,
  features: [String],
  stripe: Object,
  active: { type: Boolean, default: true },
});

export default mongoose.model('PricePlan', pricePlanSchema);