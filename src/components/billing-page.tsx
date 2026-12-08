import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadCsv, EmptyState, Field, getInvoiceSummary, Money, monthLabel, PageHeading, SectionHeading, StatusPill } from "@/components/feature-shared";
import { supabase } from "@/integrations/supabase/client";
import type { Enums } from "@/integrations/supabase/types";
import { useRentalUser } from "@/lib/app-context";
import { invalidateRentalData, invoicesQuery, paymentsQuery, readingsQuery, roomsQuery, tenantsQuery } from "@/lib/rental-data";
import { allocatePayment, calculateElectricityBill, calculateElectricityBillFromSavedReading, normalizeBillingMonth, type PaymentScope } from "@/lib/rental-domain";

const sel = "h-10 rounded-md border bg-background px-3";

export function BillingPage() {
  const user = useRentalUser();
  const qc = useQueryClient();
  const { data: rooms } = useSuspenseQuery(roomsQuery);
  const { data: tenants } = useSuspenseQuery(tenantsQuery);
  const { data: readings } = useSuspenseQuery(readingsQuery);
  const { data: invoices } = useSuspenseQuery(invoicesQuery);
  const { data: payments } = useSuspenseQuery(paymentsQuery);
  const manager = user.role !== "tenant";
  const [bill, setBill] = useState({ room_id: "", month: new Date().toISOString().slice(0, 7), current: "" });
  const [pay, setPay] = useState({ invoice_id: "", amount: "", method: "cash" as Enums<"payment_method">, scope: "both" as PaymentScope, ref: "" });
  const [busy, setBusy] = useState(false);
  const roomName = (id: string) => rooms.find((r) => r.id === id)?.room_number ?? "—";
  const tenantName = (id: string) => tenants.find((t) => t.id === id)?.full_name ?? "—";

  const room = rooms.find((r) => r.id === bill.room_id);
  const previous = room ? (readings.filter((r) => r.room_id === room.id).sort((a, b) => b.billing_month.localeCompare(a.billing_month))[0]?.current_reading ?? room.initial_meter_reading) : 0;

  async function generate(e: FormEvent) {
    e.preventDefault();
    if (!room) { toast.error("Choose a room"); return; }
    const tenant = tenants.find((t) => t.room_id === room.id && t.status === "active");
    if (!tenant) { toast.error("This room has no active tenant"); return; }
    try {
      const month = normalizeBillingMonth(bill.month);
      setBusy(true);
      const { data: savedReading, error: readingLookupError } = await supabase
        .from("meter_readings")
        .select("previous_reading,current_reading,rate_per_unit")
        .eq("room_id", room.id)
        .eq("billing_month", month)
        .maybeSingle();
      if (readingLookupError) throw new Error(readingLookupError.message);
      const currentReading = Number(bill.current);
      const calc = savedReading
        ? calculateElectricityBillFromSavedReading({
            previousReading: Number(savedReading.previous_reading),
            currentReading: Number(savedReading.current_reading),
            ratePerUnit: Number(savedReading.rate_per_unit),
          }, currentReading)
        : calculateElectricityBill(previous, currentReading, room.electricity_rate);
      if (!savedReading) {
        const { error: rErr } = await supabase.from("meter_readings").insert({ room_id: room.id, property_id: room.property_id, billing_month: month, previous_reading: previous, current_reading: currentReading, rate_per_unit: room.electricity_rate, recorded_by: user.id });
        if (rErr) throw new Error(rErr.message.includes("unique") || rErr.message.includes("duplicate") ? "A reading for this month already exists. Refresh the page and try again." : rErr.message);
      }
      const due = new Date(`${month}T00:00:00`); due.setDate(10);
      const { error } = await supabase.from("invoices").insert({ room_id: room.id, property_id: room.property_id, tenant_id: tenant.id, billing_month: month, rent_amount: room.monthly_rent, electricity_units: calc.units, electricity_rate: room.electricity_rate, electricity_amount: calc.charge, due_date: due.toISOString().slice(0, 10), created_by: user.id });
      if (error) throw new Error(error.message.includes("unique") || error.message.includes("duplicate") ? "An invoice for this room and month already exists" : error.message);
      toast.success("Invoice generated");
      setBill({ ...bill, current: "" });
    } catch (err) { toast.error(err instanceof Error ? err.message : "Could not generate invoice"); }
    setBusy(false);
    await invalidateRentalData(qc);
  }

  async function record(e: FormEvent) {
    e.preventDefault();
    const inv = invoices.find((i) => i.id === pay.invoice_id);
    if (!inv) { toast.error("Choose an invoice"); return; }
    try {
      const s = getInvoiceSummary(inv, payments);
      const a = allocatePayment(Number(pay.amount), s.rentBalance, s.electricityBalance, pay.scope);
      setBusy(true);
      const { error } = await supabase.from("payments").insert({ invoice_id: inv.id, property_id: inv.property_id, tenant_id: inv.tenant_id, amount: a.amount, rent_component: a.rentComponent, electricity_component: a.electricityComponent, payment_method: pay.method, transaction_reference: pay.ref || null, recorded_by: user.id });
      if (error) throw new Error(error.message);
      toast.success("Payment recorded");
      setPay({ ...pay, amount: "", ref: "" });
    } catch (err) { toast.error(err instanceof Error ? err.message : "Could not record payment"); }
    setBusy(false);
    await invalidateRentalData(qc);
  }

  function exportCsv() {
    downloadCsv("invoices.csv", invoices.map((i) => {
      const s = getInvoiceSummary(i, payments);
      return { month: i.billing_month.slice(0, 7), room: roomName(i.room_id), tenant: tenantName(i.tenant_id), rent: i.rent_amount, units: i.electricity_units, electricity: i.electricity_amount, total: (s.totalPaid + s.balanceDue), paid: s.totalPaid, balance: s.balanceDue, status: s.status };
    }));
  }

  const open = invoices.filter((i) => getInvoiceSummary(i, payments).status !== "paid");

  return (
    <div>
      <PageHeading eyebrow="Money" title="Billing & meters" description="Monthly rent and electricity are billed as separate items. Electricity = (current − previous reading) × rate." action={invoices.length ? <Button variant="outline" onClick={exportCsv}>Export CSV</Button> : null} />
      {manager ? (
        <div className="mb-8 grid gap-5 lg:grid-cols-2">
          <form id="generate-invoice" onSubmit={generate} className="grid gap-4 rounded-lg border bg-card p-5">
            <SectionHeading title="Generate monthly invoice" note={room ? `Previous reading: ${previous} · Rate ₹${room.electricity_rate}/unit` : "Pick a room"} />
            <Field label="Room"><select required className={sel} value={bill.room_id} onChange={(e) => setBill({ ...bill, room_id: e.target.value })}><option value="">Select room</option>{rooms.map((r) => <option key={r.id} value={r.id}>Room {r.room_number}</option>)}</select></Field>
            <Field label="Billing month"><Input type="month" required value={bill.month} onChange={(e) => setBill({ ...bill, month: e.target.value })} /></Field>
            <Field label="Current meter reading"><Input type="number" min={0} step="0.01" required value={bill.current} onChange={(e) => setBill({ ...bill, current: e.target.value })} /></Field>
            <Button disabled={busy}>Generate invoice</Button>
          </form>
          <div className="grid gap-4 rounded-lg border bg-card p-5">
            <SectionHeading title="Record payment" note={open.length ? "Cash, bank transfer or UPI. Partial payments are allowed." : "Payments can only be recorded against an invoice with a balance due."} />
            {open.length === 0 ? (
              <EmptyState
                title="No unpaid invoices"
                detail={invoices.length === 0
                  ? "Generate a monthly invoice first. Any balance due will appear here so you can record a payment."
                  : "There are no balances due right now. New invoices with an amount due will appear here."}
                action={<Button variant="outline" asChild><a href="#generate-invoice">Go to invoice form</a></Button>}
              />
            ) : (
              <form onSubmit={record} className="grid gap-4">
                <Field label="Invoice"><select required className={sel} value={pay.invoice_id} onChange={(e) => setPay({ ...pay, invoice_id: e.target.value })}><option value="">Select unpaid invoice</option>{open.map((i) => <option key={i.id} value={i.id}>Room {roomName(i.room_id)} · {monthLabel(i.billing_month)} · due ₹{getInvoiceSummary(i, payments).balanceDue}</option>)}</select></Field>
                <div className="grid gap-4 sm:grid-cols-3">
                  <Field label="Amount (₹)"><Input type="number" min={1} step="0.01" required value={pay.amount} onChange={(e) => setPay({ ...pay, amount: e.target.value })} /></Field>
                  <Field label="Method"><select className={sel} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value as Enums<"payment_method"> })}><option value="cash">Cash</option><option value="bank_transfer">Bank transfer</option><option value="upi">UPI</option></select></Field>
                  <Field label="Applies to"><select className={sel} value={pay.scope} onChange={(e) => setPay({ ...pay, scope: e.target.value as PaymentScope })}><option value="both">Rent first, then electricity</option><option value="rent">Rent only</option><option value="electricity">Electricity only</option></select></Field>
                </div>
                <Field label="Reference (optional)"><Input value={pay.ref} onChange={(e) => setPay({ ...pay, ref: e.target.value })} /></Field>
                <Button disabled={busy}>Record payment</Button>
              </form>
            )}
          </div>
        </div>
      ) : null}
      <SectionHeading title="Invoices" />
      <div className="mb-8 overflow-x-auto rounded-lg border bg-card">
        {invoices.length === 0 ? <EmptyState title="No invoices yet" detail="Generate the first monthly invoice above." /> : (
          <table className="w-full text-sm">
            <thead className="bg-muted text-left"><tr>{["Month", "Room", "Tenant", "Rent", "Electricity", "Total", "Paid", "Balance", "Status"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
            <tbody>{invoices.map((i) => { const s = getInvoiceSummary(i, payments); return (
              <tr key={i.id} className="border-t">
                <td className="p-3">{monthLabel(i.billing_month)}</td><td className="p-3">{roomName(i.room_id)}</td><td className="p-3">{tenantName(i.tenant_id)}</td>
                <td className="p-3"><Money amount={i.rent_amount} /></td><td className="p-3"><Money amount={i.electricity_amount} /> <span className="text-xs text-muted-foreground">({i.electricity_units} u)</span></td>
                <td className="p-3 font-semibold"><Money amount={(s.totalPaid + s.balanceDue)} /></td><td className="p-3"><Money amount={s.totalPaid} /></td><td className="p-3"><Money amount={s.balanceDue} /></td><td className="p-3"><StatusPill status={s.status} /></td>
              </tr>); })}</tbody>
          </table>
        )}
      </div>
      <SectionHeading title="Payment history" />
      <div className="overflow-x-auto rounded-lg border bg-card">
        {payments.length === 0 ? <EmptyState title="No payments yet" detail="Recorded payments appear here." /> : (
          <table className="w-full text-sm">
            <thead className="bg-muted text-left"><tr>{["Date", "Tenant", "Amount", "Rent", "Electricity", "Method", "Reference"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
            <tbody>{payments.map((p) => (
              <tr key={p.id} className="border-t"><td className="p-3">{p.paid_at.slice(0, 10)}</td><td className="p-3">{tenantName(p.tenant_id)}</td><td className="p-3 font-semibold"><Money amount={p.amount} /></td><td className="p-3"><Money amount={p.rent_component} /></td><td className="p-3"><Money amount={p.electricity_component} /></td><td className="p-3 capitalize">{p.payment_method.replace("_", " ")}</td><td className="p-3">{p.transaction_reference ?? "—"}</td></tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}
