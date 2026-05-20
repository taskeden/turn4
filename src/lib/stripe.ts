// IMPORTANT: Do NOT add a top-level `import Stripe from 'stripe'` here.
//
// Next.js evaluates every server module during the build step. The Stripe CJS
// entry point (cjs/stripe.cjs.node.js) runs `Stripe.initialize(...)` as a
// module-level side effect the moment it is imported, and the Stripe constructor
// throws "Neither apiKey nor config.authenticator provided" whenever it is
// called without a key — which is always the case on Vercel build workers
// where STRIPE_SECRET_KEY is absent from the build environment.
//
// The require() inside getStripe() is intentional: it defers loading the
// entire stripe package until the first real HTTP request that needs it.
// DO NOT refactor this to a top-level import.

import type Stripe from 'stripe'

let _stripe: Stripe | null = null

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) throw new Error('STRIPE_SECRET_KEY is not configured')
  if (!_stripe) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const stripeModule = require('stripe') as typeof import('stripe')
    _stripe = new stripeModule.default(key)
  }
  return _stripe
}
