/**
 * Creates a Stripe Customer Portal session for subscription management.
 *
 * Secrets: STRIPE_SECRET_KEY, APP_URL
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

    const { data: subscriptionRow, error: subscriptionError } = await supabase
      .from('user_subscriptions')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (subscriptionError) {
      throw new Error(`Failed to load subscription: ${subscriptionError.message}`);
    }

    const customerId = subscriptionRow?.stripe_customer_id?.trim();
    if (!customerId) {
      throw new AuthError('No billing account found. Subscribe first.', 400);
    }

    const appUrl = getAppUrl();
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${appUrl}/settings#billing`,
    });

    return new Response(
      JSON.stringify({ url: portalSession.url }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (error: unknown) {
    return errorResponse(error, corsHeaders);
  }
});
