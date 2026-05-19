import { stripe } from '@/lib/stripe'
import { createClient } from '@/lib/supabase/server'
import { type NextRequest } from 'next/server'
import Stripe from 'stripe'

export async function POST(request: NextRequest) {
  const body = await request.text()
  const sig = request.headers.get('stripe-signature')

  if (!sig) {
    return Response.json({ error: 'No signature' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return Response.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const supabase = await createClient()

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const pi = event.data.object as Stripe.PaymentIntent
      // Update entry payment status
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
          .from('memberships')
          .update({ status: sub.status === 'active' ? 'active' : 'pending', stripe_sub_id: sub.id })
          .eq('id', sub.metadata.membership_id)
      }
      break
    }
    case 'customer.subscription.deleted': {
      const sub = event.data.object as Stripe.Subscription
      if (sub.metadata?.membership_id) {
        await supabase
          .from('memberships')
          .update({ status: 'cancelled' })
          .eq('id', sub.metadata.membership_id)
      }
      break
    }
  }

  return Response.json({ received: true })
}
