/** When false, AI edge functions skip requireActiveSubscription (beta period). */
export function isSubscriptionGateEnabled(): boolean {
  const env = Deno.env.get('SUBSCRIPTION_GATE_ENABLED')?.trim().toLowerCase();
  if (env === 'true' || env === '1') return true;
  if (env === 'false' || env === '0') return false;
  return false;
}
