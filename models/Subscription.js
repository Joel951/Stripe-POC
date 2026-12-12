import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  stripeSubscriptionId: { type: String, required: true, unique: true },
  customerEmail: { type: String, required: true },
  priceId: { type: String, required: true },
  status: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('Subscription', subscriptionSchema);