import "server-only";

import { getRazorpayClient } from "@/lib/razorpay/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

type VerificationInput = {
  transactionId: string;
  paymentId: string;
};

type VerificationResult = {
  success: true;
  settled: boolean;
  reused: boolean;
  transactionId: string;
  invoiceId: string;
  subscriptionId: string;
  paymentId: string;
};

export class RazorpayVerificationError extends Error {
  readonly retryable = false;

  constructor(message: string) {
    super(message);
    this.name = "RazorpayVerificationError";
  }
}

function reject(message: string): never {
  throw new RazorpayVerificationError(message);
}

function unixTimestampToISO(value: number | null | undefined): string {
  if (
    typeof value !== "number" ||
    !Number.isSafeInteger(value) ||
    value <= 0
  ) {
    return reject("Invalid Razorpay subscription billing period.");
  }

  const date = new Date(value * 1000);

  if (!Number.isFinite(date.getTime())) {
    return reject("Invalid Razorpay subscription billing period.");
  }

  return date.toISOString();
}

export async function verifyAndSettleRazorpayPayment(
  input: VerificationInput
): Promise<VerificationResult> {
  const transactionId = input.transactionId?.trim();
  const paymentId = input.paymentId?.trim();

  if (
    !transactionId ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      transactionId
    )
  ) {
    reject("Invalid GymOS transaction ID.");
  }

  if (!paymentId || paymentId.length > 255) {
    reject("Invalid Razorpay payment ID.");
  }

  // M10 SaaS tables and RPCs are not yet present in generated
// Supabase Database types. Keep this compatibility cast local.
const supabase = getSupabaseAdmin() as any;
  const razorpay = getRazorpayClient();

  // 1. Fetch the GymOS transaction independently.
  const { data: transaction, error: transactionError } =
    await supabase
      .from("saas_payment_transactions")
      .select(
        [
          "id",
          "gym_id",
          "subscription_id",
          "invoice_id",
          "amount_paise",
          "currency",
          "status",
          "razorpay_payment_id",
          "razorpay_subscription_id",
          "metadata",
        ].join(",")
      )
      .eq("id", transactionId)
      .maybeSingle();

  if (transactionError) {
    throw new Error("Unable to retrieve GymOS payment transaction.");
  }

  if (!transaction) {
    reject("GymOS payment transaction not found.");
  }

  if (
    !transaction.invoice_id ||
    !transaction.razorpay_subscription_id ||
    transaction.currency !== "INR" ||
    !Number.isSafeInteger(Number(transaction.amount_paise)) ||
    Number(transaction.amount_paise) <= 0
  ) {
    reject("GymOS transaction is not eligible for verification.");
  }

  if (
    !["created", "authorized", "captured"].includes(transaction.status)
  ) {
    reject("GymOS transaction has an invalid payment status.");
  }

  if (
    transaction.razorpay_payment_id &&
    transaction.razorpay_payment_id !== paymentId
  ) {
    reject("Razorpay payment ID does not match the transaction.");
  }

  // 2. Fetch the associated GymOS invoice.
  const { data: invoice, error: invoiceError } = await supabase
    .from("saas_invoices")
    .select(
      [
        "id",
        "gym_id",
        "subscription_id",
        "total_paise",
        "currency",
        "status",
        "metadata",
      ].join(",")
    )
    .eq("id", transaction.invoice_id)
    .maybeSingle();

  if (invoiceError) {
    throw new Error("Unable to retrieve GymOS invoice.");
  }

  if (!invoice) {
    reject("GymOS invoice not found.");
  }

  if (
    invoice.gym_id !== transaction.gym_id ||
    invoice.subscription_id !== transaction.subscription_id ||
    Number(invoice.total_paise) !== Number(transaction.amount_paise) ||
    invoice.currency !== "INR" ||
    !["issued", "overdue", "paid"].includes(invoice.status)
  ) {
    reject("GymOS invoice and transaction do not match.");
  }

  // 3. Fetch payment directly from Razorpay.
  const payment = await razorpay.payments.fetch(paymentId);
  const amountRefunded = payment.amount_refunded ?? 0;

  if (
    payment.id !== paymentId ||
    payment.entity !== "payment" ||
    payment.status !== "captured" ||
    payment.captured !== true ||
    payment.amount !== Number(transaction.amount_paise) ||
    payment.currency !== "INR" ||
    payment.subscription_id !== transaction.razorpay_subscription_id ||
    !([null, "null"].includes(payment.refund_status ?? null)) ||
    amountRefunded !== 0
  ) {
    reject("Razorpay payment verification failed.");
  }

  // 4. Independently fetch the Razorpay subscription.
  const providerSubscriptionId =
    transaction.razorpay_subscription_id;

  const subscription = await razorpay.subscriptions.fetch(
    providerSubscriptionId
  );

  const invoiceMetadata = invoice.metadata as
  | Record<string, unknown>
  | null;

const expectedRazorpayPlanId =
  invoiceMetadata?.razorpay_plan_id;

if (
  subscription.id !== providerSubscriptionId ||
  subscription.status !== "active" ||
  typeof expectedRazorpayPlanId !== "string" ||
  !expectedRazorpayPlanId ||
  subscription.plan_id !== expectedRazorpayPlanId
) {
  reject("Razorpay subscription verification failed.");
}

  // 5. Only current_start and current_end define the billing period.
  const periodStart = unixTimestampToISO(
    subscription.current_start
  );

  const periodEnd = unixTimestampToISO(
    subscription.current_end
  );

  if (new Date(periodEnd).getTime() <= new Date(periodStart).getTime()) {
    reject("Invalid Razorpay subscription billing period.");
  }

  // 6. Call the atomic settlement function.
  // No gym ID, invoice ID or subscription ID is accepted from
  // the caller; the database derives these from locked records.
  const { data: settlement, error: settlementError } =
    await supabase.rpc("settle_gymos_subscription_payment", {
      p_transaction_id: transactionId,
      p_razorpay_payment_id: payment.id,
      p_amount_paise: payment.amount,
      p_currency: payment.currency,
      p_payment_status: payment.status,
      p_captured: payment.captured,
      p_amount_refunded: amountRefunded,
      p_razorpay_subscription_id: subscription.id,
      p_payment_method: payment.method ?? null,
      p_period_start: periodStart,
      p_period_end: periodEnd,
    });

  if (settlementError) {
    throw new Error("GymOS subscription settlement failed.");
  }

  if (
    !settlement ||
    typeof settlement !== "object" ||
    settlement.success !== true ||
    settlement.settled !== true
  ) {
    throw new Error("GymOS returned an invalid settlement response.");
  }

  return {
    success: true,
    settled: true,
    reused: settlement.reused === true,
    transactionId,
    invoiceId: transaction.invoice_id,
    subscriptionId: String(settlement.subscription_id),
    paymentId,
  };
}
type RenewalVerificationInput = {
  transactionId: string;
  paymentId: string;
  razorpaySubscriptionId: string;
};

export async function verifyAndSettleRazorpayRenewalPayment(
  input: RenewalVerificationInput
): Promise<VerificationResult> {
  const transactionId = input.transactionId?.trim();
  const paymentId = input.paymentId?.trim();
  const providerSubscriptionId = input.razorpaySubscriptionId?.trim();

  if (
    !transactionId ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      transactionId
    )
  ) {
    reject("Invalid GymOS renewal transaction ID.");
  }

  if (!paymentId || paymentId.length > 255) {
    reject("Invalid Razorpay payment ID.");
  }

  if (!providerSubscriptionId || providerSubscriptionId.length > 255) {
    reject("Invalid Razorpay subscription ID.");
  }

  const supabase = getSupabaseAdmin() as any;
  const razorpay = getRazorpayClient();

  // 1. Independently fetch the renewal transaction.
  const { data: transaction, error: transactionError } =
    await supabase
      .from("saas_payment_transactions")
      .select(
        [
          "id",
          "gym_id",
          "subscription_id",
          "invoice_id",
          "amount_paise",
          "currency",
          "status",
          "razorpay_payment_id",
          "razorpay_subscription_id",
          "metadata",
        ].join(",")
      )
      .eq("id", transactionId)
      .maybeSingle();

  if (transactionError) {
    throw new Error("Unable to retrieve renewal transaction.");
  }

  if (!transaction) {
    reject("Renewal transaction not found.");
  }

  if (
    !transaction.subscription_id ||
    !transaction.invoice_id ||
    transaction.razorpay_subscription_id !== null ||
    transaction.currency !== "INR" ||
    !Number.isSafeInteger(Number(transaction.amount_paise)) ||
    Number(transaction.amount_paise) <= 0 ||
    !["created", "authorized", "captured"].includes(transaction.status)
  ) {
    reject("Transaction is not eligible for renewal verification.");
  }

  if (
    transaction.metadata?.provider !== "razorpay" ||
    transaction.metadata?.purchase_type !== "renewal" ||
    transaction.metadata?.schema_version !== 2
  ) {
    reject("Invalid renewal transaction metadata.");
  }

  if (
    transaction.razorpay_payment_id &&
    transaction.razorpay_payment_id !== paymentId
  ) {
    reject("Payment ID does not match renewal transaction.");
  }

  // 2. Fetch and validate the GymOS invoice.
  const { data: invoice, error: invoiceError } = await supabase
    .from("saas_invoices")
    .select(
      [
        "id",
        "gym_id",
        "subscription_id",
        "total_paise",
        "currency",
        "status",
        "billing_period_start",
        "billing_period_end",
        "metadata",
      ].join(",")
    )
    .eq("id", transaction.invoice_id)
    .maybeSingle();

  if (invoiceError) {
    throw new Error("Unable to retrieve renewal invoice.");
  }

  if (!invoice) {
    reject("Renewal invoice not found.");
  }

  if (
    invoice.gym_id !== transaction.gym_id ||
    invoice.subscription_id !== transaction.subscription_id ||
    Number(invoice.total_paise) !== Number(transaction.amount_paise) ||
    invoice.currency !== "INR" ||
    !["issued", "overdue", "paid"].includes(invoice.status) ||
    invoice.metadata?.purchase_type !== "renewal" ||
    invoice.metadata?.schema_version !== 2
  ) {
    reject("Renewal invoice and transaction do not match.");
  }

  // 3. Fetch the existing GymOS subscription.
  const { data: gymSubscription, error: subscriptionError } =
    await supabase
      .from("gym_subscriptions")
      .select(
        [
          "id",
          "gym_id",
          "plan_id",
          "status",
          "billing_interval",
          "razorpay_subscription_id",
        ].join(",")
      )
      .eq("id", transaction.subscription_id)
      .maybeSingle();

  if (subscriptionError) {
    throw new Error("Unable to retrieve GymOS subscription.");
  }

  if (
    !gymSubscription ||
    gymSubscription.gym_id !== transaction.gym_id ||
    gymSubscription.razorpay_subscription_id !== providerSubscriptionId ||
    !["active", "past_due"].includes(gymSubscription.status)
  ) {
    reject("GymOS subscription is not eligible for renewal.");
  }

  if (
    String(gymSubscription.plan_id) !==
      invoice.metadata?.target_plan_id ||
    gymSubscription.billing_interval !==
      invoice.metadata?.billing_interval ||
    transaction.metadata?.target_plan_id !==
      invoice.metadata?.target_plan_id ||
    transaction.metadata?.billing_interval !==
      invoice.metadata?.billing_interval ||
    transaction.metadata?.razorpay_plan_id !==
      invoice.metadata?.razorpay_plan_id
  ) {
    reject("Renewal subscription configuration mismatch.");
  }

  // 4. Fetch payment independently from Razorpay.
  const payment = await razorpay.payments.fetch(paymentId);
  const amountRefunded = payment.amount_refunded ?? 0;

  if (
    payment.id !== paymentId ||
    payment.entity !== "payment" ||
    payment.status !== "captured" ||
    payment.captured !== true ||
    payment.amount !== Number(transaction.amount_paise) ||
    payment.currency !== "INR" ||
    payment.subscription_id !== providerSubscriptionId ||
    ![null, "null"].includes(payment.refund_status ?? null) ||
    amountRefunded !== 0
  ) {
    reject("Razorpay renewal payment verification failed.");
  }

  // 5. Independently fetch the Razorpay subscription.
  const providerSubscription = await razorpay.subscriptions.fetch(
    providerSubscriptionId
  );

  const expectedPlanId = invoice.metadata?.razorpay_plan_id;

  if (
    providerSubscription.id !== providerSubscriptionId ||
    providerSubscription.status !== "active" ||
    typeof expectedPlanId !== "string" ||
    !expectedPlanId ||
    providerSubscription.plan_id !== expectedPlanId
  ) {
    reject("Razorpay renewal subscription verification failed.");
  }

  // 6. Use only current_start/current_end for the provider billing cycle.
  const periodStart = unixTimestampToISO(
    providerSubscription.current_start
  );

  const periodEnd = unixTimestampToISO(
    providerSubscription.current_end
  );

  if (
    new Date(periodEnd).getTime() <=
    new Date(periodStart).getTime()
  ) {
    reject("Invalid Razorpay renewal billing period.");
  }

  // 7. Verify the period matches the invoice initialized for this cycle.
  if (
    new Date(invoice.billing_period_start).getTime() !==
      new Date(periodStart).getTime() ||
    new Date(invoice.billing_period_end).getTime() !==
      new Date(periodEnd).getTime()
  ) {
    reject("Razorpay billing period does not match renewal invoice.");
  }

  // 8. Call the dedicated atomic renewal settlement RPC.
  const { data: settlement, error: settlementError } =
    await supabase.rpc("settle_gymos_subscription_renewal", {
      p_transaction_id: transactionId,
      p_razorpay_payment_id: payment.id,
      p_amount_paise: payment.amount,
      p_currency: payment.currency,
      p_payment_status: payment.status,
      p_captured: payment.captured,
      p_amount_refunded: amountRefunded,
      p_razorpay_subscription_id: providerSubscription.id,
      p_payment_method: payment.method ?? null,
      p_period_start: periodStart,
      p_period_end: periodEnd,
    });

  if (settlementError) {
    throw new Error("GymOS renewal settlement failed.");
  }

  if (
    !settlement ||
    typeof settlement !== "object" ||
    settlement.success !== true ||
    settlement.settled !== true
  ) {
    throw new Error("GymOS returned an invalid renewal settlement.");
  }

  return {
    success: true,
    settled: true,
    reused: settlement.reused === true,
    transactionId,
    invoiceId: transaction.invoice_id,
    subscriptionId: String(settlement.subscription_id),
    paymentId,
  };
}
