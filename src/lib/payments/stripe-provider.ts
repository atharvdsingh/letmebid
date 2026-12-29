import type {
  CheckoutSessionCreationResult,
  CreateCheckoutSessionInput,
  PaymentProvider,
} from "./types";

/**
 * Stripe Checkout adapter scaffold.
 * Wire `STRIPE_SECRET_KEY` + webhook verification in `/api/webhooks/stripe`
 * and set `PAYMENT_PROVIDER=stripe` when going live.
 */
export class StripePaymentProvider implements PaymentProvider {
  readonly id = "stripe";
  readonly displayName = "Stripe";
  readonly isSimulated = false;

  async createCheckoutSession(
    _input: CreateCheckoutSessionInput
  ): Promise<CheckoutSessionCreationResult> {
    if (!process.env.STRIPE_SECRET_KEY) {
      throw new Error(
        "STRIPE_SECRET_KEY is not configured. Keep PAYMENT_PROVIDER=mock for local/demo mode."
      );
    }

    throw new Error(
      "Stripe Checkout integration is stubbed. Implement session creation here and webhook settlement in src/app/api/webhooks/stripe/route.ts."
    );
  }
}
