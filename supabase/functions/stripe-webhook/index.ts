/**
 * Stripe webhook handler for subscription lifecycle events.
 *
 * Secrets: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET
 * Config: verify_jwt = false in supabase/config.toml
 */
import Stripe from 'npm:stripe@17.7.0';
import { createServiceClient } from '../_shared/auth-utils.ts';
import {
  getStripeClient,
  mapStripeSubscriptionStatus,
  resolveUserIdFromMetadata,
  subscriptionPeriodEnd,
  type AccountStatus,
} from '../_shared/stripe-utils.ts';

async function upsertSubscriptionForUser(
  userId: string,
  patch: {
    account_status?: AccountStatus;
    stripe_customer_id?: string | null;
    stripe_subscription_id?: string | null;
    current_period_end?: string | null;
  },
): Promise<void> {
  const supabase = createServiceClient();

  const { error } = await supabase
    .from('user_subscriptions')
    .upsert(
      {
        user_id: userId,
        beta_user: false,
        ...patch,
      },
      { onConflict: 'user_id' },
    );

  if (error) {
    throw new Error(`Failed to update user_subscriptions: ${error.message}`);
  }
}

async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session): Promise<void> {
  const userId = resolveUserIdFromMetadata(session.metadata, session.client_reference_id);
  if (!userId) {
    console.warn('[stripe-webhook] checkout.session.completed missing user_id');
    return;
  }

  const subscriptionId =
    typeof session.subscription === 'string'
      ? session.subscription
      : session.subscription?.id ?? null;

  await upsertSubscriptionForUser(userId, {
    account_status: 'subscribed',
    stripe_customer_id:
      typeof session.customer === 'string'
        ? session.customer
        : session.customer?.id ?? null,
    stripe_subscription_id: subscriptionId,
  });

  if (subscriptionId) {
    const stripe = getStripeClient();
    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    await upsertSubscriptionForUser(userId, {
      account_status: mapStripeSubscriptionStatus(subscription.status),
      stripe_subscription_id: subscription.id,
      current_period_end: subscriptionPeriodEnd(subscription),
    });
  }
}

async function handleSubscriptionEvent(subscription: Stripe.Subscription): Promise<void> {
  const userId = resolveUserIdFromMetadata(subscription.metadata);
  if (!userId) {
    console.warn('[stripe-webhook] subscription event missing user_id metadata', subscription.id);
    return;
  }

  await upsertSubscriptionForUser(userId, {
    account_status: mapStripeSubscriptionStatus(subscription.status),
    stripe_customer_id:
      typeof subscription.customer === 'string'
        ? subscription.customer
        : subscription.customer?.id ?? null,
    stripe_subscription_id: subscription.id,
    current_period_end: subscriptionPeriodEnd(subscription),
  });
}

async function handleInvoicePaymentSucceeded(invoice: Stripe.Invoice): Promise<void> {
  const subscriptionId =
    typeof invoice.subscription === 'string'
      ? invoice.subscription
      : invoice.subscription?.id ?? null;

  if (!subscriptionId) {
    return;
  }

  const stripe = getStripeClient();
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  await handleSubscriptionEvent(subscription);
}

async function handleInvoicePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
  const subscriptionId =
    typeof invoice.subscription === 'string'
      ? invoice.subscription
      : invoice.subscription?.id ?? null;

  if (!subscriptionId) {
    return;
  }

  const stripe = getStripeClient();
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const userId = resolveUserIdFromMetadata(subscription.metadata);
  if (!userId) {
    console.warn('[stripe-webhook] invoice.payment_failed missing user_id', invoice.id);
    return;
  }

  await upsertSubscriptionForUser(userId, {
    account_status: 'past_due',
    stripe_subscription_id: subscription.id,
    current_period_end: subscriptionPeriodEnd(subscription),
  });
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')?.trim();
  if (!webhookSecret) {
    console.error('[stripe-webhook] STRIPE_WEBHOOK_SECRET is not configured');
    return new Response('Webhook secret not configured', { status: 500 });
  }

  const signature = req.headers.get('Stripe-Signature');
  if (!signature) {
    return new Response('Missing Stripe-Signature header', { status: 400 });
  }

  const body = await req.text();
  const stripe = getStripeClient();

  let event: Stripe.Event;
  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret);
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Invalid signature';
    console.error('[stripe-webhook] Signature verification failed:', message);
    return new Response(`Webhook Error: ${message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await handleSubscriptionEvent(event.data.object as Stripe.Subscription);
        break;
      case 'invoice.payment_succeeded':
        await handleInvoicePaymentSucceeded(event.data.object as Stripe.Invoice);
        break;
      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event.data.object as Stripe.Invoice);
        break;
      default:
        break;
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Webhook handler failed';
    console.error('[stripe-webhook] Handler error:', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
});
