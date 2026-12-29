import type {
  CheckoutSessionCreationResult,
  CreateCheckoutSessionInput,
  PaymentProvider,
} from "./types";

/**
 * Dodo Payments adapter scaffold.
 * Wire `DODO_PAYMENTS_API_KEY` + webhook verification in `/api/webhooks/dodo`
 * and set `PAYMENT_PROVIDER=dodo` when going live.
 */
export class DodoPaymentProvider implements PaymentProvider {
  readonly id = "dodo";
  readonly displayName = "Dodo Payments";
  readonly isSimulated = false;

  async createCheckoutSession(
    _input: CreateCheckoutSessionInput
  ): Promise<CheckoutSessionCreationResult> {
    if (!process.env.DODO_PAYMENTS_API_KEY) {
      throw new Error(
        "DODO_PAYMENTS_API_KEY is not configured. Keep PAYMENT_PROVIDER=mock for local/demo mode."
      );
    }

    throw new Error(
      "Dodo Payments checkout integration is stubbed. Implement session creation here and webhook settlement in src/app/api/webhooks/dodo/route.ts."
    );
  }
}
