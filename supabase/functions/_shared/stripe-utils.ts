import Stripe from 'npm:stripe@17.7.0';

export type AccountStatus = 'none' | 'subscribed' | 'past_due' | 'cancelled';

export function getStripeClient(): Stripe {
  const secretKey = Deno.env.get('STRIPE_SECRET_KEY');
  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not configured');
  }
  return new Stripe(secretKey, {
    httpClient: Stripe.createFetchHttpClient(),
  });
}

export function mapStripeSubscriptionStatus(status: Stripe.Subscription.Status): AccountStatus {
  switch (status) {
    case 'active':
    case 'trialing':
      return 'subscribed';
    case 'past_due':
    case 'unpaid':
      return 'past_due';
    case 'canceled':
    case 'incomplete_expired':
      return 'cancelled';
    case 'incomplete':
    case 'paused':
    default:
      return 'none';
  }
}

export function subscriptionPeriodEnd(subscription: Stripe.Subscription): string | null {
  const end = subscription.current_period_end;
  if (typeof end !== 'number' || !Number.isFinite(end)) {
    return null;
  }
  return new Date(end * 1000).toISOString();
}

export function resolveUserIdFromMetadata(
  metadata: Stripe.Metadata | null | undefined,
  clientReferenceId?: string | null,
): string | null {
  const fromMetadata = metadata?.user_id?.trim();
  if (fromMetadata) {
    return fromMetadata;
  }
  const fromReference = clientReferenceId?.trim();
  return fromReference || null;
}

export function getAppUrl(): string {
  const appUrl = Deno.env.get('APP_URL')?.trim();
  if (!appUrl) {
    throw new Error('APP_URL is not configured');
  }
  return appUrl.replace(/\/+$/, '');
}
