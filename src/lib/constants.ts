import type { PaymentRecordStatus, PaymentStatus, RecyclingStatus, RequestStatus, Role } from "./types";

export const APP_NAME = "SmartWaste";

export const ROLE_HOME: Record<Role, string> = {
  customer: "/dashboard",
  operator: "/operator/dashboard",
  admin: "/admin/dashboard",
};

export const ROLE_LABEL: Record<Role, string> = {
  customer: "Customer",
  operator: "Operator",
  admin: "Administrator",
};

export const TIME_SLOTS = [
  "08:00 AM - 11:00 AM",
  "11:00 AM - 02:00 PM",
  "02:00 PM - 05:00 PM",
  "05:00 PM - 08:00 PM",
] as const;

export const REQUEST_STATUSES: RequestStatus[] = [
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
  "CANCELLED",
];

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  SCHEDULED: "Scheduled",
  COLLECTED: "Collected",
  AWAITING_PAYMENT: "Awaiting Payment",
  PAID: "Paid",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: "Unpaid",
  PENDING: "Payment Pending",
  PAID: "Paid",
  FAILED: "Payment Failed",
};

export const PAYMENT_RECORD_STATUSES: PaymentRecordStatus[] = ["PAID", "PENDING", "FAILED", "CANCELLED"];

export const PAYMENT_RECORD_STATUS_LABELS: Record<PaymentRecordStatus, string> = {
  PENDING: "Pending",
  PAID: "Paid",
  FAILED: "Failed",
  CANCELLED: "Cancelled",
};

export const RECYCLING_STATUS_LABELS: Record<RecyclingStatus, string> = {
  PENDING: "Pending",
  PROCESSED: "Processed",
};

/** Statuses where a customer may cancel their own request. */
export const CUSTOMER_CANCELLABLE: RequestStatus[] = ["REQUESTED", "APPROVED", "SCHEDULED"];
/** Statuses before collection where an admin may reject, reassign or cancel. */
export const PRE_COLLECTION: RequestStatus[] = ["REQUESTED", "APPROVED", "SCHEDULED"];

export const REQUEST_STATUS_FLOW: RequestStatus[] = [
  "REQUESTED",
  "APPROVED",
  "SCHEDULED",
  "COLLECTED",
  "AWAITING_PAYMENT",
  "PAID",
  "COMPLETED",
];

export const HOW_IT_WORKS = [
  {
    title: "Choose waste categories",
    description: "Pick one or more categories and tell us roughly how much waste you have — we show the price per kg up front.",
  },
  {
    title: "Submit a pickup request",
    description: "Share your address, service area and a preferred date and time slot. You get a unique request number instantly.",
  },
  {
    title: "Get approved & scheduled",
    description: "Our team reviews your request, assigns a nearby operator and confirms your pickup schedule.",
  },
  {
    title: "Doorstep collection & weighing",
    description: "The operator collects your waste, records the actual weight and the final fee is calculated from the saved price per kg.",
  },
  {
    title: "Pay securely & track recycling",
    description: "Pay online through our secure payment gateway (Stripe or SSLCommerz) and follow every item until it is processed and recycled at a partner center.",
  },
];

export const WHY_CHOOSE_US = [
  {
    title: "Transparent per-kg pricing",
    description: "Every category shows its price per kg before you request. The price is locked at submission and used for the final fee.",
  },
  {
    title: "Verified doorstep pickup",
    description: "Approved operators confirm a schedule, weigh the waste at your door and record actual weights with proof.",
  },
  {
    title: "Secure online payments",
    description: "Payments are processed through Stripe or SSLCommerz and verified on our server before your request is marked as paid.",
  },
  {
    title: "Real recycling impact",
    description: "Recyclable and non-recyclable portions are recorded for every item, so you can see where your waste really goes.",
  },
];
