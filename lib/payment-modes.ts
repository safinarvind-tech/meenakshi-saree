/** Ways a payment can come in, chosen when the admin marks an order as paid. */
export const PAYMENT_MODES = ["Cash", "UPI", "Card", "Bank transfer", "Online (Razorpay)"] as const;
export type PaymentMode = (typeof PAYMENT_MODES)[number];

/** How the customer chose to pay at checkout, in words for the admin, invoice and Excel. */
export function paymentMethodLabel(method: string) {
  if (method === "COD") return "Cash on delivery";
  if (method === "WHATSAPP") return "WhatsApp order (UPI / bank transfer)";
  return "Online payment (Razorpay)";
}
