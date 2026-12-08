export type InvoiceStatus = "paid" | "pending" | "partially_paid" | "overdue";
export type PaymentScope = "rent" | "electricity" | "both";

export interface ElectricityCalculation {
  units: number;
  charge: number;
}

export interface InvoiceBalance {
  totalPaid: number;
  balanceDue: number;
  status: InvoiceStatus;
}

export interface PaymentAllocation {
  amount: number;
  rentComponent: number;
  electricityComponent: number;
}

const roundCurrency = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function calculateElectricityBill(
  previousReading: number,
  currentReading: number,
  ratePerUnit: number,
): ElectricityCalculation {
  if (![previousReading, currentReading, ratePerUnit].every(Number.isFinite)) {
    throw new Error("Meter readings and rate must be valid numbers");
  }
  if (previousReading < 0 || currentReading < 0 || ratePerUnit < 0) {
    throw new Error("Meter readings and rate cannot be negative");
  }
  if (currentReading < previousReading) {
    throw new Error("Current reading cannot be lower than the previous reading");
  }

  const units = currentReading - previousReading;
  return { units, charge: roundCurrency(units * ratePerUnit) };
}

export function calculateElectricityBillFromSavedReading(
  reading: { previousReading: number; currentReading: number; ratePerUnit: number },
  enteredCurrentReading: number,
): ElectricityCalculation {
  if (enteredCurrentReading !== reading.currentReading) {
    throw new Error(`A reading of ${reading.currentReading} is already saved for this month. Use that reading to generate the invoice.`);
  }
  return calculateElectricityBill(reading.previousReading, reading.currentReading, reading.ratePerUnit);
}

export function canActivateTenant(activeTenantsForRoom: number): boolean {
  return Number.isInteger(activeTenantsForRoom) && activeTenantsForRoom === 0;
}

export function normalizeBillingMonth(month: string): string {
  const match = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(month);
  if (!match) throw new Error("Billing month must be a valid date");
  const year = Number(match[1]);
  const monthNumber = Number(match[2]);
  if (monthNumber < 1 || monthNumber > 12) throw new Error("Billing month is invalid");
  return `${year}-${String(monthNumber).padStart(2, "0")}-01`;
}

export function shouldGenerateInvoice(existingMonths: string[], requestedMonth: string): boolean {
  const normalizedRequest = normalizeBillingMonth(requestedMonth);
  return !existingMonths.some((existingMonth) => normalizeBillingMonth(existingMonth) === normalizedRequest);
}

export function calculateInvoiceBalance(
  invoiceTotal: number,
  paymentAmounts: number[],
  dueDate: string,
  asOfDate: string,
): InvoiceBalance {
  const totalPaid = roundCurrency(paymentAmounts.reduce((sum, amount) => sum + amount, 0));
  const balanceDue = roundCurrency(Math.max(invoiceTotal - totalPaid, 0));
  const today = new Date(`${asOfDate.slice(0, 10)}T00:00:00.000Z`);
  const due = new Date(`${dueDate.slice(0, 10)}T00:00:00.000Z`);
  const isOverdue = balanceDue > 0 && due < today;
  const status: InvoiceStatus = balanceDue === 0
    ? "paid"
    : isOverdue
      ? "overdue"
      : totalPaid > 0
        ? "partially_paid"
        : "pending";

  return { totalPaid, balanceDue, status };
}

export function allocatePayment(
  amount: number,
  rentBalance: number,
  electricityBalance: number,
  scope: PaymentScope,
): PaymentAllocation {
  const roundedAmount = roundCurrency(amount);
  const rentDue = roundCurrency(Math.max(rentBalance, 0));
  const electricityDue = roundCurrency(Math.max(electricityBalance, 0));
  if (!Number.isFinite(roundedAmount) || roundedAmount <= 0) {
    throw new Error("Payment must be greater than zero");
  }

  let rentComponent = 0;
  let electricityComponent = 0;
  if (scope === "rent") {
    rentComponent = roundedAmount;
  } else if (scope === "electricity") {
    electricityComponent = roundedAmount;
  } else {
    rentComponent = Math.min(roundedAmount, rentDue);
    electricityComponent = roundCurrency(roundedAmount - rentComponent);
  }

  if (rentComponent > rentDue || electricityComponent > electricityDue) {
    throw new Error("Payment exceeds the selected charge balance");
  }

  return { amount: roundedAmount, rentComponent, electricityComponent };
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(amount);
}