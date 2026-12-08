import { describe, expect, it } from "vitest";

import {
  allocatePayment,
  calculateElectricityBill,
  calculateElectricityBillFromSavedReading,
  calculateInvoiceBalance,
  canActivateTenant,
  shouldGenerateInvoice,
} from "@/lib/rental-domain";

describe("rental business rules", () => {
  it("calculates 100 units and ₹800 from the brief's meter example", () => {
    expect(calculateElectricityBill(1250, 1350, 8)).toEqual({ units: 100, charge: 800 });
  });

  it("rejects a meter reading below the previous reading", () => {
    expect(() => calculateElectricityBill(1350, 1250, 8)).toThrow(
      "Current reading cannot be lower than the previous reading",
    );
  });

  it("reuses a saved meter reading when retrying invoice generation", () => {
    expect(calculateElectricityBillFromSavedReading({
      previousReading: 2427,
      currentReading: 5656,
      ratePerUnit: 12,
    }, 5656)).toEqual({ units: 3229, charge: 38748 });
  });

  it("does not generate from a different value than the saved meter reading", () => {
    expect(() => calculateElectricityBillFromSavedReading({
      previousReading: 2427,
      currentReading: 5656,
      ratePerUnit: 12,
    }, 5657)).toThrow("A reading of 5656 is already saved for this month");
  });

  it("allows only one active tenant in a room", () => {
    expect(canActivateTenant(0)).toBe(true);
    expect(canActivateTenant(1)).toBe(false);
  });

  it("does not generate a second invoice for the same room and month", () => {
    expect(shouldGenerateInvoice(["2026-03-01"], "2026-03-26")).toBe(false);
    expect(shouldGenerateInvoice(["2026-03-01"], "2026-04-01")).toBe(true);
  });

  it("keeps partial balances visible and marks unpaid past-due balances overdue", () => {
    expect(calculateInvoiceBalance(800, [250], "2026-04-05", "2026-04-03")).toEqual({
      totalPaid: 250,
      balanceDue: 550,
      status: "partially_paid",
    });
    expect(calculateInvoiceBalance(800, [250], "2026-04-05", "2026-04-06").status).toBe("overdue");
    expect(calculateInvoiceBalance(800, [800], "2026-04-05", "2026-04-06").status).toBe("paid");
  });

  it("allocates a combined payment to rent first, then electricity", () => {
    expect(allocatePayment(500, 400, 400, "both")).toEqual({
      amount: 500,
      rentComponent: 400,
      electricityComponent: 100,
    });
  });
});