import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, Field, PageHeading, SectionHeading, StatusPill } from "@/components/feature-shared";
import { supabase } from "@/integrations/supabase/client";
import { useRentalUser } from "@/lib/app-context";
import { invalidateRentalData, roomsQuery, tenantsQuery } from "@/lib/rental-data";

const empty = { room_id: "", full_name: "", phone: "", email: "", move_in_date: new Date().toISOString().slice(0, 10) };

export function TenantsPage() {
  const user = useRentalUser();
  const qc = useQueryClient();
  const { data: rooms } = useSuspenseQuery(roomsQuery);
  const { data: tenants } = useSuspenseQuery(tenantsQuery);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const occupied = new Set(tenants.filter((t) => t.status === "active").map((t) => t.room_id));
  const roomName = (id: string) => rooms.find((r) => r.id === id)?.room_number ?? "—";

  async function add(e: FormEvent) {
    e.preventDefault();
    const room = rooms.find((r) => r.id === form.room_id);
    if (!room) { toast.error("Choose a room"); return; }
    setBusy(true);
    const { error } = await supabase.from("tenants").insert({ ...form, email: form.email || null, property_id: room.property_id, status: "active" });
    setBusy(false);
    if (error) { toast.error(error.message.includes("unique") ? "That room already has an active tenant" : error.message); return; }
    toast.success("Tenant added");
    setForm(empty);
    await invalidateRentalData(qc);
  }

  async function moveOut(id: string) {
    const { error } = await supabase.from("tenants").update({ status: "moved_out", move_out_date: new Date().toISOString().slice(0, 10) }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Tenant moved out");
    await invalidateRentalData(qc);
  }

  return (
    <div>
      <PageHeading eyebrow="People" title="Tenants" description="One active tenant per room. Move a tenant out before assigning someone new." />
      {user.role !== "tenant" ? (
        <form onSubmit={add} className="mb-8 grid gap-4 rounded-lg border bg-card p-5 sm:grid-cols-3">
          <Field label="Room">
            <select required className="h-10 rounded-md border bg-background px-3" value={form.room_id} onChange={(e) => setForm({ ...form, room_id: e.target.value })}>
              <option value="">Select a vacant room</option>
              {rooms.filter((r) => !occupied.has(r.id)).map((r) => <option key={r.id} value={r.id}>Room {r.room_number}</option>)}
            </select>
          </Field>
          <Field label="Full name"><Input required value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} /></Field>
          <Field label="Phone"><Input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Email"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Move-in date"><Input type="date" required value={form.move_in_date} onChange={(e) => setForm({ ...form, move_in_date: e.target.value })} /></Field>
          <div className="flex items-end"><Button disabled={busy}>Add tenant</Button></div>
        </form>
      ) : null}
      <SectionHeading title="All tenants" />
      <div className="overflow-x-auto rounded-lg border bg-card">
        {tenants.length === 0 ? <EmptyState title="No tenants yet" detail="Add a tenant to a vacant room." /> : (
          <table className="w-full text-sm">
            <thead className="bg-muted text-left"><tr><th className="p-3">Name</th><th className="p-3">Room</th><th className="p-3">Phone</th><th className="p-3">Moved in</th><th className="p-3">Status</th><th className="p-3" /></tr></thead>
            <tbody>{tenants.map((t) => (
              <tr key={t.id} className="border-t">
                <td className="p-3 font-medium">{t.full_name}</td><td className="p-3">{roomName(t.room_id)}</td><td className="p-3">{t.phone}</td>
                <td className="p-3">{t.move_in_date}</td><td className="p-3"><StatusPill status={t.status} /></td>
                <td className="p-3 text-right">{t.status === "active" && user.role !== "tenant" ? <Button size="sm" variant="outline" onClick={() => moveOut(t.id)}>Move out</Button> : null}</td>
              </tr>))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
