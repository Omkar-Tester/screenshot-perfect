import { useMemo, useState, type FormEvent } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Building2, DoorOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { EmptyState, Field, Money, PageHeading, SectionHeading, StatusPill } from "@/components/feature-shared";
import { supabase } from "@/integrations/supabase/client";
import { useRentalUser } from "@/lib/app-context";
import { invalidateRentalData, propertiesQuery, roomsQuery, tenantsQuery } from "@/lib/rental-data";
import type { Tables } from "@/integrations/supabase/types";

type Property = Tables<"properties">;
type Room = Tables<"rooms">;
type PropertyForm = { name: string; address: string; city: string; state: string; postal_code: string; description: string };
type RoomForm = { room_number: string; floor: string; area_sqft: string; monthly_rent: string; security_deposit: string; electricity_rate: string; initial_meter_reading: string; notes: string };

const emptyProperty: PropertyForm = { name: "", address: "", city: "", state: "", postal_code: "", description: "" };
const emptyRoom: RoomForm = { room_number: "", floor: "", area_sqft: "", monthly_rent: "", security_deposit: "", electricity_rate: "8", initial_meter_reading: "0", notes: "" };

export function PropertiesPage() {
  const user = useRentalUser();
  const queryClient = useQueryClient();
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const { data: rooms } = useSuspenseQuery(roomsQuery);
  const { data: tenants } = useSuspenseQuery(tenantsQuery);
  const [propertyDialog, setPropertyDialog] = useState(false);
  const [roomDialog, setRoomDialog] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [roomPropertyId, setRoomPropertyId] = useState("");
  const [propertyForm, setPropertyForm] = useState<PropertyForm>(emptyProperty);
  const [roomForm, setRoomForm] = useState<RoomForm>(emptyRoom);
  const [saving, setSaving] = useState(false);
  const isManager = user.role !== "tenant";

  const activeByRoom = useMemo(() => new Map(
    tenants.filter((tenant) => tenant.status === "active" && !tenant.move_out_date).map((tenant) => [tenant.room_id, tenant]),
  ), [tenants]);

  function openProperty(property?: Property) {
    setEditingProperty(property ?? null);
    setPropertyForm(property ? {
      name: property.name,
      address: property.address,
      city: property.city,
      state: property.state,
      postal_code: property.postal_code ?? "",
      description: property.description ?? "",
    } : emptyProperty);
    setPropertyDialog(true);
  }

  function openRoom(propertyId: string, room?: Room) {
    setRoomPropertyId(propertyId);
    setEditingRoom(room ?? null);
    setRoomForm(room ? {
      room_number: room.room_number,
      floor: room.floor ?? "",
      area_sqft: String(room.area_sqft),
      monthly_rent: String(room.monthly_rent),
      security_deposit: String(room.security_deposit),
      electricity_rate: String(room.electricity_rate),
      initial_meter_reading: String(room.initial_meter_reading),
      notes: room.notes ?? "",
    } : emptyRoom);
    setRoomDialog(true);
  }

  async function saveProperty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: propertyForm.name.trim(),
        address: propertyForm.address.trim(),
        city: propertyForm.city.trim(),
        state: propertyForm.state.trim(),
        postal_code: propertyForm.postal_code.trim() || null,
        description: propertyForm.description.trim() || null,
      };
      const result = editingProperty
        ? await supabase.from("properties").update(payload).eq("id", editingProperty.id)
        : await supabase.from("properties").insert({ ...payload, created_by: user.id });
      if (result.error) throw result.error;
      await invalidateRentalData(queryClient);
      setPropertyDialog(false);
      toast.success(editingProperty ? "Property updated" : "Property added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save this property");
    } finally {
      setSaving(false);
    }
  }

  async function saveRoom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        property_id: roomPropertyId,
        room_number: roomForm.room_number.trim(),
        floor: roomForm.floor.trim() || null,
        area_sqft: Number(roomForm.area_sqft || 0),
        monthly_rent: Number(roomForm.monthly_rent || 0),
        security_deposit: Number(roomForm.security_deposit || 0),
        electricity_rate: Number(roomForm.electricity_rate || 0),
        initial_meter_reading: Number(roomForm.initial_meter_reading || 0),
        notes: roomForm.notes.trim() || null,
      };
      const result = editingRoom
        ? await supabase.from("rooms").update(payload).eq("id", editingRoom.id)
        : await supabase.from("rooms").insert(payload);
      if (result.error) throw result.error;
      await invalidateRentalData(queryClient);
      setRoomDialog(false);
      toast.success(editingRoom ? "Room updated" : "Room added");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save this room");
    } finally {
      setSaving(false);
    }
  }

  async function removeProperty(property: Property) {
    if (!window.confirm(`Delete ${property.name}? Its room, tenant, agreement, and billing records will also be removed.`)) return;
    const { error } = await supabase.from("properties").delete().eq("id", property.id);
    if (error) toast.error(error.message);
    else {
      await invalidateRentalData(queryClient);
      toast.success("Property removed");
    }
  }

  async function removeRoom(room: Room) {
    if (!window.confirm(`Delete room ${room.room_number}? Related rental records will also be removed.`)) return;
    const { error } = await supabase.from("rooms").delete().eq("id", room.id);
    if (error) toast.error(error.message);
    else {
      await invalidateRentalData(queryClient);
      toast.success("Room removed");
    }
  }

  return (
    <div>
      <PageHeading eyebrow="Property portfolio" title="Properties & rooms" description="Keep building details, room rates, deposits, and occupancy in one place." action={user.role === "admin" ? <Button onClick={() => openProperty()}><Plus /> Add property</Button> : undefined} />
      {properties.length === 0 ? (
        <section className="panel-surface"><EmptyState title="No properties yet" detail={user.role === "admin" ? "Add your first property to start setting up rooms and tenants." : "No properties are assigned to your account yet."} action={user.role === "admin" ? <Button onClick={() => openProperty()}><Plus /> Add property</Button> : undefined} /></section>
      ) : (
        <div className="grid gap-5">
          {properties.map((property) => {
            const propertyRooms = rooms.filter((room) => room.property_id === property.id);
            const occupied = propertyRooms.filter((room) => activeByRoom.has(room.id)).length;
            return (
              <section key={property.id} className="panel-surface overflow-hidden">
                <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
                  <div className="flex gap-4">
                    <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground"><Building2 className="size-5" aria-hidden="true" /></span>
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-bold text-foreground">{property.name}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">{property.address}, {property.city}, {property.state}{property.postal_code ? ` ${property.postal_code}` : ""}</p>
                      {property.description ? <p className="mt-2 text-sm text-muted-foreground">{property.description}</p> : null}
                      <p className="mt-3 text-xs text-muted-foreground">{propertyRooms.length} rooms · {occupied} occupied · {propertyRooms.length - occupied} vacant</p>
                    </div>
                  </div>
                  {isManager ? (
                    <div className="flex shrink-0 gap-2">
                      <Button type="button" variant="outline" size="sm" onClick={() => openRoom(property.id)}><Plus /> Add room</Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${property.name}`} title="Edit property" onClick={() => openProperty(property)}><Pencil /></Button>
                      <Button type="button" variant="ghost" size="icon" aria-label={`Delete ${property.name}`} title="Delete property" onClick={() => void removeProperty(property)}><Trash2 className="text-destructive" /></Button>
                    </div>
                  ) : null}
                </div>
                {propertyRooms.length === 0 ? (
                  <EmptyState title="No rooms added" detail="Add room numbers, monthly rent, deposits, and the electricity rate." action={isManager ? <Button variant="outline" onClick={() => openRoom(property.id)}><Plus /> Add first room</Button> : undefined} />
                ) : (
                  <div className="overflow-x-auto px-5 pb-3 sm:px-6">
                    <SectionHeading title="Rooms" note="Occupancy and monthly charges" />
                    <table className="w-full min-w-[660px] text-left text-sm">
                      <thead><tr className="border-b border-border text-xs uppercase text-muted-foreground"><th className="py-3 pr-4 font-medium">Room</th><th className="py-3 pr-4 font-medium">Tenant</th><th className="py-3 pr-4 font-medium">Monthly rent</th><th className="py-3 pr-4 font-medium">Deposit</th><th className="py-3 pr-4 font-medium">Electricity</th><th className="py-3 font-medium">Status</th><th className="py-3" /></tr></thead>
                      <tbody className="divide-y divide-border">
                        {propertyRooms.map((room) => {
                          const tenant = activeByRoom.get(room.id);
                          return (
                            <tr key={room.id}>
                              <td className="py-3 pr-4"><span className="font-semibold text-foreground">{room.room_number}</span><span className="ml-2 text-xs text-muted-foreground">{room.floor ? `Floor ${room.floor}` : ""}</span></td>
                              <td className="py-3 pr-4 text-muted-foreground">{tenant?.full_name ?? "—"}</td>
                              <td className="py-3 pr-4 text-foreground"><Money amount={room.monthly_rent} /></td>
                              <td className="py-3 pr-4 text-foreground"><Money amount={room.security_deposit} /></td>
                              <td className="py-3 pr-4 text-foreground">₹{room.electricity_rate}/unit</td>
                              <td className="py-3"><StatusPill status={tenant ? "occupied" : "vacant"} /></td>
                              <td className="py-3 text-right"><div className="flex justify-end gap-1"><Button type="button" variant="ghost" size="icon" aria-label={`Edit room ${room.room_number}`} title="Edit room" onClick={() => openRoom(property.id, room)}><Pencil /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Delete room ${room.room_number}`} title="Delete room" onClick={() => void removeRoom(room)}><Trash2 className="text-destructive" /></Button></div></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <Dialog open={propertyDialog} onOpenChange={setPropertyDialog}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>{editingProperty ? "Edit property" : "Add property"}</DialogTitle><DialogDescription>Enter the building details used on tenant bills and reports.</DialogDescription></DialogHeader>
          <form onSubmit={saveProperty} className="grid gap-4 py-2 sm:grid-cols-2">
            <Field label="Property name" className="sm:col-span-2"><Input required value={propertyForm.name} onChange={(event) => setPropertyForm({ ...propertyForm, name: event.target.value })} /></Field>
            <Field label="Street address" className="sm:col-span-2"><Input required value={propertyForm.address} onChange={(event) => setPropertyForm({ ...propertyForm, address: event.target.value })} /></Field>
            <Field label="City"><Input required value={propertyForm.city} onChange={(event) => setPropertyForm({ ...propertyForm, city: event.target.value })} /></Field>
            <Field label="State"><Input required value={propertyForm.state} onChange={(event) => setPropertyForm({ ...propertyForm, state: event.target.value })} /></Field>
            <Field label="Postal code"><Input value={propertyForm.postal_code} onChange={(event) => setPropertyForm({ ...propertyForm, postal_code: event.target.value })} /></Field>
            <Field label="Notes" className="sm:col-span-2"><textarea className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring" value={propertyForm.description} onChange={(event) => setPropertyForm({ ...propertyForm, description: event.target.value })} /></Field>
            <DialogFooter className="sm:col-span-2"><Button type="button" variant="outline" onClick={() => setPropertyDialog(false)}>Cancel</Button><Button disabled={saving}>{saving ? "Saving…" : "Save property"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={roomDialog} onOpenChange={setRoomDialog}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader><DialogTitle>{editingRoom ? "Edit room" : "Add room"}</DialogTitle><DialogDescription>Set the room’s rent, deposit, and electricity rate.</DialogDescription></DialogHeader>
          <form onSubmit={saveRoom} className="grid gap-4 py-2 sm:grid-cols-2">
            <Field label="Room number"><Input required value={roomForm.room_number} onChange={(event) => setRoomForm({ ...roomForm, room_number: event.target.value })} /></Field>
            <Field label="Floor"><Input value={roomForm.floor} onChange={(event) => setRoomForm({ ...roomForm, floor: event.target.value })} /></Field>
            <Field label="Area (sq ft)"><Input type="number" min="0" step="0.01" value={roomForm.area_sqft} onChange={(event) => setRoomForm({ ...roomForm, area_sqft: event.target.value })} /></Field>
            <Field label="Monthly rent (₹)"><Input required type="number" min="0" step="0.01" value={roomForm.monthly_rent} onChange={(event) => setRoomForm({ ...roomForm, monthly_rent: event.target.value })} /></Field>
            <Field label="Security deposit (₹)"><Input type="number" min="0" step="0.01" value={roomForm.security_deposit} onChange={(event) => setRoomForm({ ...roomForm, security_deposit: event.target.value })} /></Field>
            <Field label="Electricity rate (₹ / kWh)"><Input required type="number" min="0" step="0.01" value={roomForm.electricity_rate} onChange={(event) => setRoomForm({ ...roomForm, electricity_rate: event.target.value })} /></Field>
            <Field label="Opening meter reading"><Input type="number" min="0" step="0.001" value={roomForm.initial_meter_reading} onChange={(event) => setRoomForm({ ...roomForm, initial_meter_reading: event.target.value })} /></Field>
            <Field label="Room notes" className="sm:col-span-2"><textarea className="min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-1 focus-visible:ring-ring" value={roomForm.notes} onChange={(event) => setRoomForm({ ...roomForm, notes: event.target.value })} /></Field>
            <DialogFooter className="sm:col-span-2"><Button type="button" variant="outline" onClick={() => setRoomDialog(false)}>Cancel</Button><Button disabled={saving}>{saving ? "Saving…" : "Save room"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}