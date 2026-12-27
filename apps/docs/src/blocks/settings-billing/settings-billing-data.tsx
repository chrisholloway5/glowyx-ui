export interface Subscription {
  /** The name of the plan. */
  plan: string;
  /** `ending` was cancelled and runs until its end. `failed`: the last payment didn't go through. */
  status: "trial" | "active" | "failed" | "ending" | "free";
  period: "month" | "year";
  seats: number;
  /** What one seat costs in a period: a decimal in the currency. */
  seatPrice: string;
  /** An ISO 4217 code. */
  currency: string;
  /** What is charged next, as your server has worked it out. `null` when nothing will be. */
  next: { amount: string; date: string } | null;
  /** How the tax stands to the sums, in words: "incl. 19% VAT". */
  tax: string;
  /** The day on which a trial or a cancelled plan ends, or until which all goes on without the payment. */
  until?: string;
  /** What failed: the sum, its day and why. */
  failed?: { amount: string; date: string; reason: string };
}

export type PaymentMethod =
  /** `brand` is one of these, or a name as it is to be read: "JCB". `expires` is its last month: "2027-08". */
  | {
      kind: "card";
      brand: "visa" | "mastercard" | "amex" | (string & {});
      last4: string;
      expires: string;
    }
  /** By bank transfer, so many days after each bill. */
  | { kind: "bill"; days: number };

/** Who the bills are made out to. */
export interface BillTo {
  company: string;
  /** With its lines as they stand on a letter. */
  address: string;
  taxNumber: string;
  email: string;
}

export interface Usage {
  id: string;
  label: string;
  /** "62 of 100 GB", in words. */
  text: string;
  /** How much of it is taken, from 0 to 1. `null` when there is no limit. */
  share: number | null;
}

export interface Bill {
  number: string;
  /** The day on the bill: "2026-06-15". */
  date: string;
  amount: string;
  currency: string;
  status: "open" | "paid" | "failed" | "refunded";
  /** Where the file is. */
  href: string;
}

export const subscription: Subscription = {
  plan: "Studio",
  status: "active",
  period: "month",
  seats: 9,
  seatPrice: "12.00",
  currency: "USD",
  next: { amount: "108.00", date: "2026-07-15" },
  tax: "Tax isn’t included.",
};

export const payment: PaymentMethod | null = {
  kind: "card",
  brand: "visa",
  last4: "4242",
  expires: "2027-08",
};

export const billTo: BillTo = {
  company: "Harbour Studio Ltd",
  address: "4 Quay Lane\nBristol BS1 4QA\nUnited Kingdom",
  taxNumber: "",
  email: "bills@harbour.example",
};

export const usage: readonly Usage[] = [
  { id: "seats", label: "People", text: "9 of 9 seats", share: 1 },
  { id: "files", label: "Files", text: "62 of 100 GB", share: 0.62 },
  { id: "plans", label: "Plans", text: "88, without a limit", share: null },
];

/** The last three. The others stand on a page of their own. */
export const bills: readonly Bill[] = [
  { number: "TOL-0014", date: "2026-06-15", status: "paid" },
  { number: "TOL-0013", date: "2026-05-15", status: "paid" },
  { number: "TOL-0012", date: "2026-04-15", status: "paid" },
].map((bill) => ({
  ...(bill as Pick<Bill, "number" | "date" | "status">),
  amount: "108.00",
  currency: "USD",
  href: `#${bill.number}`,
}));

/** Where one goes from here. `null` leaves a link out, for whoever that page is closed to. */
export const hrefs: {
  plan: string | null;
  seats: string | null;
  bills: string;
  cancel: string | null;
  /** Where a payment that failed is paid: the page of Payment Failed. Without it the notice only replaces the card. */
  pay?: string | null;
} = {
  plan: "#plans",
  seats: "#seats",
  bills: "#all-bills",
  cancel: "#cancel",
  pay: "#pay",
};

/** The language of the dates and sums. */
export const locale = "en-US";

export const labels = {
  plan: "Plan",
  next: "Next payment",
  /** `null`: nothing will be charged. */
  nothing: "Nothing will be charged.",
  on: (day: string) => `on ${day}`,
  /** `price` is that of one seat. */
  madeOf: (seats: number, price: string, period: "month" | "year") =>
    `${seats === 1 ? "1 person" : `${seats} people`} at ${price} a ${period}`,
  statuses: {
    trial: "Trial",
    active: "Active",
    failed: "Payment missing",
    ending: "Cancelled",
    free: "Free",
  },
  changePlan: "Change the plan",
  changeSeats: "Change the seats",

  trial: (day: string) => `You are trying it out until ${day}`,
  trialText: (sum: string | undefined) =>
    sum
      ? `After that it costs ${sum} each time. Cancel before then, and nothing is charged.`
      : "After that it ends by itself, and nothing is charged.",
  failed: (sum: string, day: string) => `The payment of ${sum} on ${day} didn’t go through`,
  pay: (sum: string) => `Pay ${sum}`,
  failedText: (reason: string, until: string | undefined) =>
    until
      ? `${reason} Everything goes on until ${until}. After that, plans can be read and not changed.`
      : reason,
  ending: (day: string) => `The plan ends on ${day}`,
  endingText:
    "Until then all goes on as before. After it, plans can be read and not changed. Nothing is deleted.",
  keep: "Keep the plan",
  isKept: "The plan goes on as before.",

  payment: "How it is paid",
  card: (brand: string, last4: string) => `${brand}, ending in ${last4}`,
  expires: (month: string) => `Runs out at the end of ${month}`,
  tooEarly: "This card runs out before the next payment.",
  byBill: "By bank transfer",
  byBillText: (days: number) =>
    `Each bill is due within ${days} days. The account stands on the bill.`,
  noPayment: "There is no card yet.",
  addCard: "Add a card",
  replace: "Replace the card",
  /** Said when the new card stands above already, and when it is still to come. */
  replaced: "This card is used from now on.",
  replacedSoon: "Done. The new card stands here as soon as our payment provider has confirmed it.",
  /** The fields are the provider's, so nobody here ever has the number. */
  replaceNote: "The number goes straight to our payment provider.",

  billTo: "Who gets the bill",
  company: "Company or name",
  address: "Address",
  taxNumber: "Tax number",
  taxNumberHint: "It stands on every bill from now on.",
  email: "Email for the bills",
  notGiven: "Not given",
  change: "Change",
  changeBillTo: "Change who gets the bill",
  cancelChange: "Cancel",
  noCompany: "Enter who the bill is made out to.",
  noAddress: "Enter the address.",
  noEmail: "Enter where the bills go.",
  wrongEmail: "This isn’t a whole address, such as bills@example.com.",
  billToSaved: "Saved. The next bill is made out like this.",
  /** The form was closed before an answer came. */
  billToStopped: "It was on its way already, so it may be saved all the same.",

  usage: "What you use",
  usageText: "Against what the plan holds.",

  bills: "Bills",
  noBills: "There are no bills yet.",
  allBills: "All bills",
  billStatuses: { open: "Open", paid: "Paid", failed: "Failed", refunded: "Paid back" },
  download: "Download",
  downloadOf: (number: string, day: string) => `Download bill ${number} of ${day}, PDF`,

  cancel: "Cancel the plan",
  cancelText: (day: string | undefined) =>
    day
      ? `You can cancel at any time. The plan then runs until ${day}, which is paid already.`
      : "You can cancel at any time.",

  loading: "Loading",
  error: "Error:",
  warning: "Warning:",
  offline: "No answer came, so it may not have changed. Try again.",
  wait: "That was too often. Wait a while, and try again.",
  /** Stands there until `actions` are yours. */
  sample: "This is a sample: nothing was changed.",
  form: {
    save: "Save",
    nothing: "Nothing to save",
    failed: "No answer came, so it may not be saved. Try again.",
    wait: "That wasn’t saved. Wait a moment and try again.",
    invalid: "Some fields need a look",
    changedElsewhere: "This was changed elsewhere while you were typing.",
    takeOver: "Show the new values",
    leaveTitle: "Leave without saving?",
    leaveText: "What you typed will be lost.",
    stay: "Keep editing",
    leave: "Leave",
  },
};
