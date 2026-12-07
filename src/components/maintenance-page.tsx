import { useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, Field, PageHeading, SectionHeading, StatusPill } from "@/components/feature-shared";
import { supabase } from "@/integrations/supabase/client";
import type { Enums } from "@/integrations/supabase/types";
import { useRentalUser } from "@/lib/app-context";
import { invalidateRentalData, maintenanceQuery, roomsQuery } from "@/lib/rental-data";

export function MaintenancePage() {
  const user = useRentalUser();
  const qc = useQueryClient();
  const { data: rooms } = useSuspenseQuery(roomsQuery);
  const { data: requests } = useSuspenseQuery(maintenanceQuery);
  const [form, setForm] = useState({ room_id: "", title: "", description: "" });
  const roomName = (id: string | null) => rooms.find((r) => r.id === id)?.room_number ?? "—";

  async function add(e: FormEvent) {
    e.preventDefault();
    const room = rooms.find((r) => r.id === form.room_id);
    if (!room) { toast.error("Choose a room"); return; }
    const { error } = await supabase.from("maintenance_requests").insert({ ...form, property_id: room.property_id, submitted_by: user.id });
    if (error) { toast.error(error.message); return; }
    toast.success("Request logged");
    setForm({ room_id: "", title: "", description: "" });
    await invalidateRentalData(qc);
  }

  async function setStatus(id: string, status: Enums<"maintenance_status">) {
    const { error } = await supabase.from("maintenance_requests").update({ status, resolved_on: status === "resolved" ? new Date().toISOString().slice(0, 10) : null }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    await invalidateRentalData(qc);
  }

  return (
    <div>
      <PageHeading eyebrow="Upkeep" title="Maintenance" description="Log repairs and track them until resolved." />
      <form onSubmit={add} className="mb-8 grid gap-4 rounded-lg border bg-card p-5 sm:grid-cols-3">
        <Field label="Room"><select required className="h-10 rounded-md border bg-background px-3" value={form.room_id} onChange={(e) => setForm({ ...form, room_id: e.target.value })}><option value="">Select room</option>{rooms.map((r) => <option key={r.id} value={r.id}>Room {r.room_number}</option>)}</select></Field>
        <Field label="Issue"><Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
        <Field label="Details"><Input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
        <div><Button>Log request</Button></div>
      </form>
      <SectionHeading title="Requests" />
      <div className="overflow-x-auto rounded-lg border bg-card">
        {requests.length === 0 ? <EmptyState title="No requests" detail="Nothing needs fixing right now." /> : (
          <table className="w-full text-sm">
            <thead className="bg-muted text-left"><tr>{["Date", "Room", "Issue", "Status", ""].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
            <tbody>{requests.map((r) => (
              <tr key={r.id} className="border-t"><td className="p-3">{r.requested_on}</td><td className="p-3">{roomName(r.room_id)}</td><td className="p-3"><p className="font-medium">{r.title}</p><p className="text-xs text-muted-foreground">{r.description}</p></td><td className="p-3"><StatusPill status={r.status} /></td>
                <td className="p-3 text-right">{user.role !== "tenant" && r.status !== "resolved" ? <div className="flex justify-end gap-2">{r.status === "open" ? <Button size="sm" variant="outline" onClick={() => setStatus(r.id, "in_progress")}>Start</Button> : null}<Button size="sm" onClick={() => setStatus(r.id, "resolved")}>Resolve</Button></div> : null}</td></tr>
            ))}</tbody>
          </table>
        )}
      </div>
    </div>
  );
}
