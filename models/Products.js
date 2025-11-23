const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  stripeProductId: { type: String, required: true, unique: true },
  name: String,
});

module.exports = mongoose.model('Product', productSchema);