/**
 * Creates a Stripe Checkout session for the Toggled Beta subscription.
 *
 * Secrets: STRIPE_SECRET_KEY, STRIPE_BETA_PRICE_ID, APP_URL
 */
import { getCorsHeaders, handleCorsPreFlight } from '../_shared/cors-headers.ts';
import {
  requireAuth,
  createServiceClient,
  errorResponse,
  AuthError,
} from '../_shared/auth-utils.ts';
import { getAppUrl, getStripeClient } from '../_shared/stripe-utils.ts';

const corsHeaders = getCorsHeaders();

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return handleCorsPreFlight();
  }

  try {
    const { user } = await requireAuth(req);
    const supabase = createServiceClient();
    const stripe = getStripeClient();

    const priceId = Deno.env.get('STRIPE_BETA_PRICE_ID')?.trim();
    if (!priceId) {
      throw new Error('STRIPE_BETA_PRICE_ID is not configured');
    }

    const { data: subscriptionRow, error: subscriptionError } = await supabase
      .from('user_subscriptions')
      .select('stripe_customer_id, account_status, beta_user')
      .eq('user_id', user.id)
      .maybeSingle();

    if (subscriptionError) {
      throw new Error(`Failed to load subscription: ${subscriptionError.message}`);
    }

    if (subscriptionRow?.beta_user === true) {
      throw new AuthError('Beta users already have full access', 400);
    }

    if (subscriptionRow?.account_status === 'subscribed') {
      throw new AuthError('You already have an active subscription', 400);
    }

    let customerId = subscriptionRow?.stripe_customer_id ?? null;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email ?? undefined,
        metadata: { user_id: user.id },
      });
      customerId = customer.id;

      const { error: updateError } = await supabase
        .from('user_subscriptions')
        .upsert(
          {
            user_id: user.id,
            stripe_customer_id: customerId,
            account_status: subscriptionRow?.account_status ?? 'none',
            beta_user: false,
          },
          { onConflict: 'user_id' },
        );

      if (updateError) {
        throw new Error(`Failed to save Stripe customer: ${updateError.message}`);
      }
    }

    const appUrl = getAppUrl();
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price: priceId, quantity: 1 }],
      payment_method_types: ['card'],
      allow_promotion_codes: true,
      metadata: { user_id: user.id },
      subscription_data: {
        metadata: { user_id: user.id },
      },
      success_url: `${appUrl}/pricing?checkout=success`,
      cancel_url: `${appUrl}/pricing?checkout=cancelled`,
    });

    if (!session.url) {
      throw new Error('Stripe did not return a checkout URL');
    }

    return new Response(
      JSON.stringify({ url: session.url }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error: unknown) {
    return errorResponse(error, corsHeaders);
  }
});
