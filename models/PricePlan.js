const mongoose = require('mongoose');

const pricePlanSchema = new mongoose.Schema({
  stripePriceId: { type: String, required: true, unique: true },
  nickname: String,
  amount: Number,
  currency: String,
  lookup_key: String,
  description: String,
  features: [String],
  stripe:Object,
  active: { type: Boolean, default: true },
});

module.exports = mongoose.model('PricePlan', pricePlanSchema);