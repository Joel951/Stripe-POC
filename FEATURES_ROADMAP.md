# Stripe POC - Features Roadmap

This document outlines additional Stripe concepts to implement for a comprehensive proof-of-concept.

---

## Core Missing Concepts

### 1. **Customer Management**
- [ ] Create/retrieve/update/delete customers
- [ ] Customer portal (billing management UI)
- [ ] Customer payment methods
- [ ] Customer balance & credit notes

### 2. **Subscription Lifecycle**
- [ ] Cancel subscription (immediate / at period end)
- [ ] Pause / resume subscriptions
- [ ] Update subscription (change plan, quantity, trial)
- [ ] Subscription schedules (phased upgrades/downgrades)
- [ ] Trial periods (trial_end, trial_settings)
- [ ] Proration behavior configuration
- [ ] Subscription items (multiple prices per subscription)

### 3. **Billing & Invoices**
- [ ] Invoice creation, preview, finalize
- [ ] Invoice items (add-ons, one-time charges)
- [ ] Billing cycles & proration handling
- [ ] Automatic tax calculation (Stripe Tax)
- [ ] Invoice PDF generation & emailing
- [ ] Credit notes (refunds, adjustments)

### 4. **Payment Methods**
- [ ] Setup Intents (save payment method for later)
- [ ] Payment Intents (one-time payments)
- [ ] Attach/detach payment methods to customers
- [ ] Payment method types: Card, ACH, SEPA, iDEAL, etc.
- [ ] Apple Pay / Google Pay / Link integration
- [ ] Payment method authentication (3D Secure)

### 5. **Advanced Pricing Models**
- [ ] **Usage-based / metered billing**
  - [ ] Per-unit pricing
  - [ ] Tiered pricing (graduated)
  - [ ] Volume pricing
  - [ ] Package pricing
- [ ] Multiple prices per subscription
- [ ] Promotional codes & coupons
  - [ ] Percent off
  - [ ] Amount off
  - [ ] Free trial
  - [ ] Duration limits (once, repeating, forever)
- [ ] Price transformations (tax behavior, currency options)

### 6. **Webhooks - Additional Events**
```
- invoice.payment_succeeded
- invoice.payment_failed
- invoice.created
- invoice.finalized
- customer.subscription.updated
- customer.subscription.deleted
- customer.subscription.trial_will_end
- payment_method.attached
- payment_method.detached
- checkout.session.expired
- checkout.session.completed (already implemented)
- charge.refunded
- charge.dispute.created
- charge.dispute.updated
- customer.updated
- customer.deleted
```

### 7. **Refunds & Disputes**
- [ ] Full refunds
- [ ] Partial refunds
- [ ] Refund reasons (duplicate, fraudulent, requested_by_customer)
- [ ] Dispute handling (evidence submission)
- [ ] Dispute webhook events
- [ ] Radar rules integration

### 8. **Multi-currency & International**
- [ ] Multiple currencies per price
- [ ] Local payment methods
  - [ ] iDEAL (Netherlands)
  - [ ] SEPA Direct Debit (EU)
  - [ ] Boleto (Brazil)
  - [ ] Konbini (Japan)
  - [ ] Bacs Direct Debit (UK)
  - [ ] Pre-authorized debits (Canada)
- [ ] Currency conversion handling

---

## Architecture & Reliability Improvements

### Reliability Patterns
- [ ] **Idempotency keys** on all mutating endpoints
- [ ] **Retry logic** with exponential backoff for Stripe API calls
- [ ] **Webhook acknowledgment** pattern (200 within 10s, then process)
- [ ] **Webhook signature verification** (already implemented)
- [ ] **Dead letter queue** for failed webhook processing

### Error Handling
- [ ] Comprehensive Stripe error code handling
  - `card_declined`, `expired_card`, `incorrect_cvc`
  - `insufficient_funds`, `processing_error`
  - `rate_limit`, `api_connection_error`
- [ ] User-friendly error messages mapping
- [ ] Structured error logging with context

### Observability
- [ ] Audit logging for all Stripe operations
- [ ] Metrics: API latency, success rates, webhook processing time
- [ ] Distributed tracing (correlation IDs)
- [ ] Health check endpoint

### Testing & Development
- [ ] Stripe CLI integration for local webhook testing
- [ ] Test mode / live mode configuration
- [ ] Test card numbers documentation
- [ ] Webhook testing scripts
- [ ] Integration test suite

---

## Suggested Implementation Priority

### Phase 1: Foundation (High Impact)
| Feature | Effort | Value |
|---------|--------|-------|
| Customer CRUD | Low | Enables all other features |
| Customer Portal | Low | Immediate user value |
| Subscription cancel/pause/resume | Medium | Core lifecycle |
| More webhook events | Low | Complete event handling |

### Phase 2: Billing Flexibility (Medium Impact)
| Feature | Effort | Value |
|---------|--------|-------|
| Usage-based billing | High | Key SaaS pattern |
| Coupons/promotions | Medium | Marketing essential |
| Invoice preview & one-time charges | Medium | Flexible billing |
| Payment methods (Setup Intent) | Medium | Saved cards |

### Phase 3: Production Ready (Lower Impact)
| Feature | Effort | Value |
|---------|--------|-------|
| Refunds & disputes | Medium | Edge cases |
| Multi-currency/local payments | High | International |
| Radar/fraud protection | Medium | Security |
| Comprehensive retry/idempotency | Medium | Reliability |

---

## Implementation Notes

### Database Schema Extensions Needed

```javascript
// Customer model
{
  stripeCustomerId: { type: String, unique: true },
  email: String,
  name: String,
  paymentMethods: [{ type: String }], // PaymentMethod IDs
  defaultPaymentMethod: String,
  metadata: Object
}

// Usage records for metered billing
{
  stripeSubscriptionItemId: String,
  quantity: Number,
  timestamp: Date,
  action: 'increment' | 'set'
}

// Coupon/Promotion tracking
{
  stripeCouponId: String,
  code: String,
  percentOff: Number,
  amountOff: Number,
  duration: 'once' | 'repeating' | 'forever',
  maxRedemptions: Number
}
```

### New Endpoints to Add

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/customers` | Create customer |
| GET | `/customers/:id` | Get customer |
| POST | `/customers/:id/payment-methods` | Attach payment method |
| GET | `/customers/:id/payment-methods` | List payment methods |
| POST | `/subscriptions/:id/cancel` | Cancel subscription |
| POST | `/subscriptions/:id/pause` | Pause subscription |
| POST | `/subscriptions/:id/resume` | Resume subscription |
| POST | `/subscriptions/:id/update` | Change plan/quantity |
| POST | `/usage-records` | Report usage (metered) |
| POST | `/coupons` | Create coupon |
| POST | `/promotion-codes` | Create promotion code |
| POST | `/invoices/preview` | Preview invoice |
| POST | `/refunds` | Create refund |

---

## References

- [Stripe API Reference](https://stripe.com/docs/api)
- [Stripe Billing Guide](https://stripe.com/docs/billing)
- [Webhook Best Practices](https://stripe.com/docs/webhooks/best-practices)
- [Testing Checklist](https://stripe.com/docs/testing)
- [Going Live Checklist](https://stripe.com/docs/checklist)

---

*Generated as part of Stripe POC expansion planning*