import { DodoPaymentProvider } from "./dodo-provider";
import { MockPaymentProvider } from "./mock-provider";
import { StripePaymentProvider } from "./stripe-provider";
import type { PaymentProvider } from "./types";

let cachedProvider: PaymentProvider | null = null;

/**
 * Factory returning the active payment provider (`PAYMENT_PROVIDER=mock|dodo|stripe`).
 * Defaults to `mock` when unset.
 */
export function getPaymentProvider(): PaymentProvider {
  if (cachedProvider) return cachedProvider;

  const key = (process.env.PAYMENT_PROVIDER || "mock").toLowerCase();
  switch (key) {
    case "mock":
      cachedProvider = new MockPaymentProvider();
      return cachedProvider;
    case "dodo":
      cachedProvider = new DodoPaymentProvider();
      return cachedProvider;
    case "stripe":
      cachedProvider = new StripePaymentProvider();
      return cachedProvider;
    default:
      throw new Error(
        `Unsupported PAYMENT_PROVIDER="${key}". Register an adapter in src/lib/payments/index.ts.`
      );
  }
}
