/**
 * Payments & ledger domain
 * Provider-led collection/payout (Paystack) + Woosh internal ledger.
 * Brands fund before selection. Woosh's commission is calculated by the backend and
 * charged to the brand on top of the creator's compensation (see ./breakdown); creators
 * are paid their full compensation. Paystack processing fees are separate.
 */
import { brand } from "@/lib/brand";

export const PAYMENT_PROVIDER = brand.paymentProvider;
export const MVP_CURRENCIES = brand.mvpCurrencies;

export type ObligationLifecycle =
  | "PENDING_FUNDING"
  | "FUNDED"
  | "COMMITTED"
  | "APPROVED"
  | "PROCESSING"
  | "PAID"
  | "FAILED"
  | "REVERSED"
  | "DISPUTED";
