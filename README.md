# Stripe API POC

A proof-of-concept backend for Stripe subscription management with MongoDB integration.

## Overview

This project demonstrates how to integrate Stripe's API with a Bun/Express backend and MongoDB. It provides RESTful endpoints for managing products, price plans, and subscriptions, with webhook handling for subscription lifecycle events.

## Features

- **Product Management**: Auto-sync products between Stripe and MongoDB
- **Price Plans**: Create, update, and deactivate subscription price plans
- **Subscriptions**: Handle checkout sessions and store subscription data
- **Webhook Integration**: Secure webhook endpoint for subscription events
- **MongoDB Integration**: Mongoose schemas for persistent data storage

## Tech Stack

- **Runtime**: Bun
- **Framework**: Express.js
- **Database**: MongoDB (via Mongoose)
- **Payment Gateway**: Stripe API

## Prerequisites

- [Bun](https://bun.sh/) (v1.0+)
- MongoDB (running locally or connection URI)
- Stripe account with API keys
- Stripe webhook endpoint configured

## Installation

```bash
# Clone the repository
git clone <repository-url>
cd stripe-poc

# Install dependencies
bun install
```

## Environment Variables

Create a `.env` file in the root directory:

```env
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
PRODUCT_NAME=your_product_name
MONGODB_URI=mongodb://localhost:27017/stripe-api
```

## Configuration

| Variable | Description |
|----------|-------------|
| `STRIPE_SECRET_KEY` | Your Stripe secret API key |
| `STRIPE_WEBHOOK_SECRET` | Your Stripe webhook signing secret |
| `PRODUCT_NAME` | The default product name to manage in Stripe |
| `MONGODB_URI` | MongoDB connection string |

## API Endpoints

### Product Management

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/plans` | List all price plans |

### Price Plans

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/plans` | Create a new price plan |
| POST | `/plans/:id/deactivate` | Deactivate a price plan |
| POST | `/plans/:id/update` | Update a price plan's amount/name |

### Subscription

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/create-subscription-session` | Create checkout session for subscription |

### Webhooks

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/webhook` | Handle Stripe webhook events |

## Request/Response Examples

### Create Price Plan

**Request:**
```json
POST /plans
{
  "nickname": "Pro Plan",
  "amount": 2999,
  "currency": "usd",
  "lookup_key": "pro_monthly",
  "description": "Monthly pro subscription",
  "features": ["Feature A", "Feature B"]
}
```

**Response:**
```json
{
  "id": "price_xxx",
  "object": "price",
  "nickname": "Pro Plan",
  "unit_amount": 2999,
  "currency": "usd",
  ...
}
```

### Create Subscription Session

**Request:**
```json
POST /create-subscription-session
{
  "priceId": "price_xxx",
  "email": "customer@example.com"
}
```

**Response:**
```json
{
  "url": "https://checkout.stripe.com/pay/xxx"
}
```

## Database Models

### Product
- `stripeProductId` (String, required, unique)
- `name` (String)

### PricePlan
- `stripePriceId` (String, required, unique)
- `nickname` (String)
- `amount` (Number)
- `currency` (String)
- `lookup_key` (String)
- `description` (String)
- `features` (Array[String])
- `stripe` (Object)
- `active` (Boolean)

### Subscription
- `stripeSubscriptionId` (String, required, unique)
- `customerEmail` (String, required)
- `priceId` (String, required)
- `status` (String, required)
- `createdAt` (Date)

## Development

```bash
# Start server
bun start

# Start development server with watch mode
bun run dev

# Server runs on http://localhost:3000
```

## Docker / VPS Deployment

1. Copy `.env.example` to `.env` on your VPS and fill in your Stripe keys:
   ```bash
   cp .env.example .env
   ```
2. Build and start the API + MongoDB containers in the background:
   ```bash
   docker compose up -d --build
   ```
3. Check logs:
   ```bash
   docker compose logs -f app
   ```

## Webhook Configuration

Configure your Stripe webhook endpoint at:
```
http://localhost:3000/webhook
```

Subscribe to the following events:
- `checkout.session.completed`

## Security Notes

- Never commit your `.env` file to version control
- Use environment-specific Stripe keys for different environments
- Always verify webhook signatures before processing events

## Project Structure

```
├── index.js              # Main application entry point
├── models/
│   ├── Products.js       # Product schema
│   ├── PricePlan.js    # Price plan schema
│   └── Subscription.js # Subscription schema
├── .env                  # Environment variables (gitignored)
├── .gitignore           # Git ignore patterns
└── package.json         # Project dependencies
```

## Scripts

| Script | Description |
|--------|-------------|
| `bun start` | Start server with Bun |
| `bun run dev` | Start development server with `bun --watch` |
| `bun test` | Run tests with Bun |

## License

ISC

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a pull request

---

🤖 Generated with [Claude Code](https://claude.com/claude-code)