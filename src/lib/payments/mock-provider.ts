import type {
  CheckoutSessionCreationResult,
  CreateCheckoutSessionInput,
  PaymentProvider,
} from "./types";

/**
 * Built-in simulated payment provider.
 * Redirects users to `/checkout/mock?sessionId=...` where they can simulate
 * a successful payment (settling the bid) or cancellation without real charges.
 */
export class MockPaymentProvider implements PaymentProvider {
  readonly id = "mock";
  readonly displayName = "Simulated Checkout";
  readonly isSimulated = true;

  async createCheckoutSession(
    input: CreateCheckoutSessionInput
  ): Promise<CheckoutSessionCreationResult> {
    const url = new URL("/checkout/mock", input.origin);
    url.searchParams.set("sessionId", input.sessionId);

    return {
      sessionId: input.sessionId,
      provider: this.id,
      checkoutUrl: `${url.pathname}${url.search}`,
    };
  }
}
