import { getStripe } from '@/lib/stripe'
import { createClient } from '@/lib/supabase/server'
import { type NextRequest, NextResponse } from 'next/server'
// `import type` — erased at compile time, no runtime require of the stripe package.
// A value import here would load the Stripe SDK at module-eval time and break
// the build when STRIPE_SECRET_KEY is absent. See src/lib/stripe.ts for details.
import type Stripe from 'stripe'

export async function POST(request: NextRequest) {
  if (!process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json({ error: 'Stripe not configured' }, { status: 503 })
  }

  const body = await request.text()
  const sig = request.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'No signature' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const supabase = await createClient()

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const pi = event.data.object as Stripe.PaymentIntent
      if (pi.metadata?.entry_id) {
        await supabase
          .from('entries')
          .update({ status: 'confirmed', entry_fee_paid: pi.amount / 100, stripe_pi_id: pi.id })
          .eq('id', pi.metadata.entry_id)
      }
      break
    }
    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const sub = event.data.object as Stripe.Subscription
      if (sub.metadata?.membership_id) {
        await supabase
          .from('tenant_memberships')
          .update({ status: sub.status === 'active' ? 'active' : 'pending', stripe_sub_id: sub.id })
          .eq('id', sub.metadata.membership_id)
      }
      break
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      if (sub.metadata?.membership_id) {
        await supabase
          .from('tenant_memberships')
          .update({ status: 'cancelled' })
          .eq('id', sub.metadata.membership_id)
      }
      break
    }
  }

  return NextResponse.json({ received: true })
}
