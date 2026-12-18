/** Ways a payment can come in, chosen when the admin marks an order as paid. */
export const PAYMENT_MODES = ["Cash", "UPI", "Card", "Bank transfer", "Online (Razorpay)"] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];
