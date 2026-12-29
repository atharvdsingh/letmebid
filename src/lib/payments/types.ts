import type { BoardKind, IdentityType } from "@/lib/domain/types";

export interface CreateCheckoutSessionInput {
  sessionId: string;
  identityKey: string;
  identityType: IdentityType;
  sourceUrl: string;
  slug: string;
  displayHost: string;
  title: string;
  description: string;
  iconUrl: string | null;
  categorySlug: string;
  chargeCents: number;
  targetAllTimeCents: number;
  board: BoardKind;
  origin: string;
}

export interface CheckoutSessionCreationResult {
  sessionId: string;
  provider: string;
  checkoutUrl: string;
}

/**
 * Modular payment provider interface.
 * Implement this contract for Dodo Payments, Stripe, Polar, etc., and
 * select it in `src/lib/payments/index.ts` via `PAYMENT_PROVIDER`.
 */
export interface PaymentProvider {
  readonly id: string;
  readonly displayName: string;
  readonly isSimulated: boolean;

  createCheckoutSession(
    input: CreateCheckoutSessionInput
  ): Promise<CheckoutSessionCreationResult>;
}
