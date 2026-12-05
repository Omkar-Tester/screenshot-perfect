import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Tables } from "@/integrations/supabase/types";
import { calculateInvoiceBalance, formatInr } from "@/lib/rental-domain";

type Invoice = Tables<"invoices">;
type Payment = Tables<"payments">;

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="max-w-3xl">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.12em] text-success">{eyebrow}</p>
        <h1 className="font-display text-3xl font-bold text-foreground">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function SectionHeading({ title, note, action }: { title: string; note?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-lg font-bold text-foreground">{title}</h2>
        {note ? <p className="mt-1 text-sm text-muted-foreground">{note}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Field({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <label className={`grid gap-1.5 text-sm font-medium text-foreground ${className}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}

export function ChoiceField({
  value,
  onValueChange,
  options,
  placeholder,
  className,
}: {
  value: string;
  onValueChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  placeholder: string;
  className?: string;
}) {
  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={className}><SelectValue placeholder={placeholder} /></SelectTrigger>
      <SelectContent>
        {options.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return (
    <div className="grid min-h-40 place-items-center px-6 py-10 text-center">
      <div className="max-w-sm">
        <p className="font-semibold text-foreground">{title}</p>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{detail}</p>
        {action ? <div className="mt-4">{action}</div> : null}
      </div>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const success = ["paid", "active", "resolved", "moved_in"].includes(normalized);
  const warning = ["pending", "partially_paid", "open", "in_progress", "draft"].includes(normalized);
  const variant = success || warning ? "secondary" : normalized === "overdue" || normalized === "cancelled" || normalized === "terminated" ? "destructive" : "outline";
  const colorClass = success
    ? "border-transparent bg-success-soft text-success"
    : warning
      ? "border-transparent bg-warning-soft text-warning"
      : "";
  const label = normalized.replaceAll("_", " ");
  return <Badge variant={variant} className={`capitalize ${colorClass}`}>{label}</Badge>;
}

export function getInvoiceSummary(invoice: Invoice, payments: Payment[], asOfDate = new Date().toISOString().slice(0, 10)) {
  const invoicePayments = payments.filter((payment) => payment.invoice_id === invoice.id);
  const balance = calculateInvoiceBalance(
    invoice.total_amount ?? invoice.rent_amount + invoice.electricity_amount,
    invoicePayments.map((payment) => payment.amount),
    invoice.due_date,
    asOfDate,
  );
  const rentPaid = invoicePayments.reduce((sum, payment) => sum + payment.rent_component, 0);
  const electricityPaid = invoicePayments.reduce((sum, payment) => sum + payment.electricity_component, 0);
  return {
    ...balance,
    rentPaid,
    electricityPaid,
    rentBalance: Math.max(invoice.rent_amount - rentPaid, 0),
    electricityBalance: Math.max(invoice.electricity_amount - electricityPaid, 0),
    invoicePayments,
  };
}

export function Money({ amount, className = "" }: { amount: number; className?: string }) {
  return <span className={`currency-value ${className}`}>{formatInr(amount)}</span>;
}

export function monthLabel(date: string): string {
  return new Intl.DateTimeFormat("en-IN", { month: "short", year: "numeric" }).format(new Date(`${date.slice(0, 7)}-01T00:00:00`));
}

export function downloadCsv(filename: string, rows: Array<Record<string, string | number | null>>) {
  if (rows.length === 0) return;
  const headers = Object.keys(rows[0] ?? {});
  const cell = (value: string | number | null | undefined) => {
    const stringValue = value == null ? "" : String(value);
    return `"${stringValue.replaceAll('"', '""')}"`;
  };
  const csv = [headers.map(cell).join(","), ...rows.map((row) => headers.map((header) => cell(row[header] ?? "")).join(","))].join("\r\n");
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}