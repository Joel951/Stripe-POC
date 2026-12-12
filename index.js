import express from 'express';
import Stripe from 'stripe';
import mongoose from 'mongoose';
import Product from './models/Products.js';
import PricePlan from './models/PricePlan.js';
import Subscription from './models/Subscription.js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
const app = express();

// Use raw body for webhook verification
app.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
  } catch (err) {
    console.error('❌ Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // ✅ Handle checkout.session.completed
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;

    try {
      const subscription = await stripe.subscriptions.retrieve(session.subscription);
      const customer = await stripe.customers.retrieve(session.customer);

      console.log('✅ Subscription created:', subscription.id);
      console.log('👤 Customer email:', customer.email);

      // TODO: Save to your DB
      // Example:
        await Subscription.create({
            stripeSubscriptionId: subscription.id,
            customerEmail: customer.email,
            priceId: subscription.items.data[0].price.id,
            status: subscription.status
        });


    } catch (err) {
      console.error('❌ Error fetching subscription/customer:', err.message);
    }
  }

  res.status(200).send();
});

app.use(express.json());

// ❤️ Health check
app.get('/health', (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;
  res.status(isDbConnected ? 200 : 503).json({
    status: isDbConnected ? 'ok' : 'degraded',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    database: isDbConnected ? 'connected' : 'disconnected',
  });
});

const PRODUCT_NAME = process.env.PRODUCT_NAME;
let productId = null;

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/stripe-api';

mongoose.connect(MONGODB_URI);

// 🔄 Ensure product exists on startup
async function ensureProductExists() {
  const existingProduct = await Product.findOne({ name: PRODUCT_NAME });

  if (existingProduct) {
    productId = existingProduct.stripeProductId;
    console.log('✅ Product found in DB:', productId);
    return;
  }

  const products = await stripe.products.list({ limit: 100 });
  const existing = products.data.find(p => p.name === PRODUCT_NAME);

  if (existing) {
    productId = existing.id;
  } else {
    const created = await stripe.products.create({ name: PRODUCT_NAME });
    productId = created.id;
  }

  await Product.create({ stripeProductId: productId, name: PRODUCT_NAME });
  console.log('🆕 Product saved to DB:', productId);
}

// 🧱 Create a price plan
app.post('/plans', async (req, res) => {
  const { nickname, amount, currency, lookup_key, description,features } = req.body;

  try {
    const price = await stripe.prices.create({
      unit_amount: amount,
      currency,
      recurring: { interval: 'month' },
      product: productId,
      nickname,
      lookup_key,
      metadata: { description,features: JSON.stringify(features || []) }
    });

    await PricePlan.create({
      stripePriceId: price.id,
      nickname,
      amount,
      currency,
      lookup_key,
      description,
      features,
      stripe:price,
      active: true
    });

    res.json(price);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ❌ Deactivate a price plan
app.post('/plans/:id/deactivate', async (req, res) => {
  try {
    const updated = await stripe.prices.update(req.params.id, { active: false });
    await PricePlan.findOneAndUpdate({ stripePriceId: req.params.id }, { active: false });
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ✏️ Update price plan name and amount
app.post('/plans/:id/update', async (req, res) => {
  const { nickname, amount } = req.body;

  try {
    // First, retrieve the existing price to get all its details
    const existingPrice = await stripe.prices.retrieve(req.params.id);
    
    // Also get the current plan from database to preserve metadata
    const existingPlan = await PricePlan.findOne({ stripePriceId: req.params.id });
    
    if (!existingPlan) {
      return res.status(404).json({ error: 'Price plan not found' });
    }

    // Deactivate the old price
    await stripe.prices.update(req.params.id, {
      active: false
    });

    // Create metadata object from existing plan
    const metadata = {};
    
    if (existingPlan.description) metadata.description = existingPlan.description;
    if (existingPlan.features && existingPlan.features.length > 0) {
      metadata.features = JSON.stringify(existingPlan.features);
    }

    // Use the recurring object from existingPrice (from Stripe API) not from request
    // Clean it up to ensure no empty strings
    const recurring = { ...existingPrice.recurring };
    
    // Ensure trial_period_days is either a number or null/undefined, never empty string
    if (recurring.trial_period_days === "" || recurring.trial_period_days === null) {
      delete recurring.trial_period_days; // Remove it entirely if empty or null
    }
    
    // Remove any other empty fields
    if (recurring.meter === "" || recurring.meter === null) {
      delete recurring.meter;
    }

    // Create a new price with the updated amount and preserved metadata
    const newPrice = await stripe.prices.create({
      product: existingPrice.product,
      unit_amount: parseInt(amount), // Ensure it's a number
      currency: existingPrice.currency,
      nickname: nickname || existingPrice.nickname,
      recurring: recurring, // Use the cleaned recurring object from Stripe
      active: true,
      metadata: metadata
    });

    
    // Update your database to use the new price ID, preserve other fields
    await PricePlan.findOneAndUpdate(
      { stripePriceId: req.params.id },
      { 
        stripePriceId: newPrice.id,
        nickname: nickname || existingPrice.nickname,
        amount: parseInt(amount),
        // Preserve all other fields that weren't updated
        currency: existingPlan.currency,
        lookup_key: existingPlan.lookup_key,
        description: existingPlan.description,
        features: existingPlan.features,
        stripe:newPrice,
        active: true
      }
    );

    res.json({
      message: 'Price updated successfully',
      oldPrice: req.params.id,
      newPrice: newPrice.id,
      data: newPrice
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/plans', async (req, res) => {
  try {
    const plans = await PricePlan.find();
    res.json(plans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/create-subscription-session', async (req, res) => {
  const { priceId, email } = req.body;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      customer_email: email,
      shipping_address_collection: {
        allowed_countries: ['IN', 'US'],
      },
      metadata: {
        prefilled_city: 'Pune',
        prefilled_state: 'Maharashtra',
        prefilled_zip: '411001'
      },
      success_url: 'http://localhost:3000/success?session_id={CHECKOUT_SESSION_ID}',
      cancel_url: 'http://localhost:3000/cancel',
    });

    res.json({ url: session.url });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 🔃 Start server
app.listen(PORT, async () => {
  await ensureProductExists();
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});