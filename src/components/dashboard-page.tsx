import { useMemo, type ReactNode } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Activity, ArrowDownRight, ArrowUpRight, Building2, CircleDollarSign, Gauge, Users } from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { EmptyState, getInvoiceSummary, Money, PageHeading, SectionHeading, StatusPill } from "@/components/feature-shared";
import { invoicesQuery, maintenanceQuery, paymentsQuery, propertiesQuery, roomsQuery, tenantsQuery } from "@/lib/rental-data";
import { useRentalUser } from "@/lib/app-context";

function Metric({ label, value, note, icon: Icon, tone = "navy" }: { label: string; value: ReactNode; note: string; icon: typeof Building2; tone?: "navy" | "green" | "amber" }) {
  const toneClass = tone === "green" ? "bg-success-soft text-success" : tone === "amber" ? "bg-warning-soft text-warning" : "bg-secondary text-secondary-foreground";
  return (
    <article className="metric-surface p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <p className="mt-3 font-display text-2xl font-bold text-foreground">{value}</p>
        </div>
        <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${toneClass}`}><Icon className="size-5" aria-hidden="true" /></span>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">{note}</p>
    </article>
  );
}

export function DashboardPage() {
  const user = useRentalUser();
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const { data: rooms } = useSuspenseQuery(roomsQuery);
  const { data: tenants } = useSuspenseQuery(tenantsQuery);
  const { data: invoices } = useSuspenseQuery(invoicesQuery);
  const { data: payments } = useSuspenseQuery(paymentsQuery);
  const { data: maintenance } = useSuspenseQuery(maintenanceQuery);

  const activeTenants = tenants.filter((tenant) => tenant.status === "active" && !tenant.move_out_date);
  const occupiedRooms = new Set(activeTenants.map((tenant) => tenant.room_id)).size;
  const currentMonth = new Date().toISOString().slice(0, 7);
  const collectedThisMonth = payments
    .filter((payment) => payment.paid_at.slice(0, 7) === currentMonth)
    .reduce((sum, payment) => sum + payment.amount, 0);
  const electricityCollected = payments
    .filter((payment) => payment.paid_at.slice(0, 7) === currentMonth)
    .reduce((sum, payment) => sum + payment.electricity_component, 0);
  const summaries = invoices.map((invoice) => ({ invoice, summary: getInvoiceSummary(invoice, payments) }));
  const overdueBalance = summaries.filter(({ summary }) => summary.status === "overdue").reduce((sum, item) => sum + item.summary.balanceDue, 0);
  const electricityBilled = invoices
    .filter((invoice) => invoice.billing_month.slice(0, 7) === currentMonth)
    .reduce((sum, invoice) => sum + invoice.electricity_amount, 0);
  const openRequests = maintenance.filter((request) => request.status === "open" || request.status === "in_progress").length;

  const chartData = useMemo(() => {
    const months = Array.from({ length: 6 }, (_, index) => {
      const monthDate = new Date();
      monthDate.setDate(1);
      monthDate.setMonth(monthDate.getMonth() - (5 - index));
      const key = `${monthDate.getFullYear()}-${String(monthDate.getMonth() + 1).padStart(2, "0")}`;
      return {
        key,
        label: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(monthDate),
        total: payments.filter((payment) => payment.paid_at.slice(0, 7) === key).reduce((sum, payment) => sum + payment.amount, 0),
      };
    });
    return months;
  }, [payments]);

  const greetingName = user.fullName.trim().split(" ")[0] || "there";

  return (
    <div>
      <PageHeading
        eyebrow={user.role === "tenant" ? "Your rental" : "Portfolio overview"}
        title={user.role === "tenant" ? `Welcome, ${greetingName}` : "A clear view of your rentals"}
        description={user.role === "tenant" ? "Your bills, payment history, and property updates are gathered here." : "Track occupancy, rent collection, electricity, and property activity in one place."}
      />

      {user.role === "tenant" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Metric label="Active rental" value={activeTenants.length ? "Current" : "Not assigned"} note="Your linked tenancy status" icon={Building2} />
          <Metric label="Payments recorded" value={String(payments.length)} note="Receipts available in billing" icon={CircleDollarSign} tone="green" />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric label="Properties" value={String(properties.length)} note="Assigned and managed buildings" icon={Building2} />
          <Metric label="Occupied rooms" value={`${occupiedRooms} / ${rooms.length}`} note={`${Math.max(rooms.length - occupiedRooms, 0)} currently vacant`} icon={Users} tone="green" />
          <Metric label="Collected this month" value={<Money amount={collectedThisMonth} />} note="Rent and electricity payments" icon={CircleDollarSign} />
          <Metric label="Outstanding" value={<Money amount={overdueBalance} />} note="Past-due invoice balances" icon={ArrowDownRight} tone="amber" />
        </div>
      )}

      {user.role !== "tenant" ? (
        <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,0.8fr)]">
          <section className="panel-surface p-5 sm:p-6">
            <SectionHeading title="Monthly collections" note="Payments received across the last six months" />
            {payments.length ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 5" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }} tickFormatter={(value: number) => value >= 100000 ? `₹${(value / 100000).toFixed(1)}L` : `₹${Math.round(value / 1000)}k`} />
                    <Tooltip formatter={(value) => [`₹${Number(value).toLocaleString("en-IN")}`, "Collected"]} />
                    <Bar dataKey="total" className="fill-chart-1" radius={[5, 5, 0, 0]} maxBarSize={42} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="Collections will appear here" detail="Record a rent or electricity payment to start your monthly view." />
            )}
          </section>

          <section className="panel-surface p-5 sm:p-6">
            <SectionHeading title="Electricity this month" note="Separate room-wise charges and collections" />
            <div className="flex items-center justify-between border-b border-border py-4">
              <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-accent text-accent-foreground"><Gauge className="size-4" /></span><span className="text-sm text-muted-foreground">Billed</span></div>
              <Money amount={electricityBilled} className="font-semibold text-foreground" />
            </div>
            <div className="flex items-center justify-between border-b border-border py-4">
              <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-success-soft text-success"><ArrowUpRight className="size-4" /></span><span className="text-sm text-muted-foreground">Collected</span></div>
              <Money amount={electricityCollected} className="font-semibold text-foreground" />
            </div>
            <div className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-lg bg-warning-soft text-warning"><Activity className="size-4" /></span><span className="text-sm text-muted-foreground">Open repairs</span></div>
              <span className="font-display text-xl font-bold text-foreground">{openRequests}</span>
            </div>
          </section>
        </div>
      ) : null}

      <section className="mt-6 panel-surface p-5 sm:p-6">
        <SectionHeading title={user.role === "tenant" ? "Recent payments" : "Recent invoices"} note={user.role === "tenant" ? "Your latest payment records" : "Latest rent and electricity balances"} />
        {user.role === "tenant" ? (
          payments.length ? (
            <div className="divide-y divide-border">
              {payments.slice(0, 5).map((payment) => (
                <div key={payment.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                  <div><p className="text-sm font-semibold text-foreground">{payment.payment_method.replaceAll("_", " ")}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(payment.paid_at).toLocaleDateString("en-IN")}</p></div>
                  <Money amount={payment.amount} className="font-semibold text-foreground" />
                </div>
              ))}
            </div>
          ) : <EmptyState title="No payments yet" detail="Your receipts will appear once a payment is recorded." />
        ) : (
          invoices.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead><tr className="border-b border-border text-xs uppercase text-muted-foreground"><th className="py-3 pr-4 font-medium">Period</th><th className="py-3 pr-4 font-medium">Room</th><th className="py-3 pr-4 font-medium">Tenant</th><th className="py-3 pr-4 font-medium">Total</th><th className="py-3 font-medium">Status</th></tr></thead>
                <tbody className="divide-y divide-border">
                  {summaries.slice(0, 5).map(({ invoice, summary }) => (
                    <tr key={invoice.id}>
                      <td className="py-3 pr-4 text-foreground">{invoice.billing_month.slice(0, 7)}</td>
                      <td className="py-3 pr-4 text-foreground">{rooms.find((room) => room.id === invoice.room_id)?.room_number ?? "—"}</td>
                      <td className="py-3 pr-4 text-foreground">{tenants.find((tenant) => tenant.id === invoice.tenant_id)?.full_name ?? "Tenant"}</td>
                      <td className="py-3 pr-4 font-semibold text-foreground"><Money amount={invoice.total_amount ?? invoice.rent_amount + invoice.electricity_amount} /></td>
                      <td className="py-3"><StatusPill status={summary.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState title="No invoices generated" detail="Add a property, room, and active tenant to begin monthly billing." />
        )}
      </section>
    </div>
  );
}