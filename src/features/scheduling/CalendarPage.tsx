import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { addDays, format, parseISO } from 'date-fns';
import { CalendarDays, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { checkAppointmentConflict } from '@/domain/scheduling';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { generateId } from '@/utils/format';
import { toast } from 'sonner';

export function CalendarPage() {
  const { activeBranchId } = useAppStore();
  const navigate = useNavigate();
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [createOpen, setCreateOpen] = useState(false);

  const [form, setForm] = useState({
    ticketId: '',
    technicianId: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '11:00',
    endTime: '12:00',
  });

  const appointments = useLiveQuery(() => db.appointments.toArray(), []) || [];
  const technicians = useLiveQuery(() => db.technicians.toArray(), []) || [];
  const exceptions = useLiveQuery(() => db.availabilityExceptions.toArray(), []) || [];
  const tickets = useLiveQuery(() => db.serviceTickets.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const eqMap = useMemo(() => new Map(equipment.map((e) => [e.id, e.equipmentId])), [equipment]);
  const tktMap = useMemo(() => new Map(tickets.map((t) => [t.id, t])), [tickets]);

  const branchTechs = useMemo(
    () => technicians.filter((t) => activeBranchId === 'ALL' || t.branchId === activeBranchId),
    [technicians, activeBranchId]
  );

  const dayAppts = useMemo(
    () =>
      appointments.filter(
        (a) =>
          a.date === selectedDate &&
          a.status !== 'Cancelled' &&
          (activeBranchId === 'ALL' || a.branchId === activeBranchId)
      ),
    [appointments, selectedDate, activeBranchId]
  );

  const handleShift = (days: number) => {
    setSelectedDate(format(addDays(parseISO(selectedDate), days), 'yyyy-MM-dd'));
  };

  const handleCreate = async () => {
    const ticket = tickets.find((t) => t.id === form.ticketId);
    const tech = technicians.find((t) => t.id === form.technicianId);
    if (!ticket || !tech) {
      toast.error('Select both a service ticket and a technician.');
      return;
    }

    const conflict = checkAppointmentConflict({
      technician: tech,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      travelBufferMinutes: 20,
      existingAppointments: appointments,
      exceptions,
    });

    if (conflict.hasConflict) {
      toast.error(`Scheduling blocked: ${conflict.reason}`);
      return;
    }

    await db.appointments.add({
      id: generateId(),
      appointmentNo: `LEO-APT-${String(appointments.length + 200).padStart(4, '0')}`,
      ticketId: ticket.id,
      customerId: ticket.customerId,
      locationId: ticket.locationId,
      equipmentId: ticket.equipmentId,
      branchId: ticket.branchId,
      zoneId: ticket.zoneId,
      technicianId: tech.id,
      serviceCategoryName: ticket.serviceCategoryName,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      travelBufferMinutes: 20,
      status: 'Scheduled',
    });

    await db.serviceTickets.update(ticket.id, {
      assignedTechnicianId: tech.id,
      scheduledDate: form.date,
      scheduledStart: form.startTime,
      scheduledEnd: form.endTime,
      status: 'Scheduled',
    });

    toast.success(`Appointment scheduled for ${tech.name} (${form.startTime}–${form.endTime})`);
    setCreateOpen(false);
    setSelectedDate(form.date);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Daily Service Calendar & Timeline"
        subtitle="Resource-based technician schedule with automated overlap, leave, and travel-buffer validation."
        actions={
          <>
            <div className="inline-flex items-center gap-1 border border-border rounded-md bg-card p-0.5">
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleShift(-1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-7 border-0 text-xs w-36"
              />
              <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleShift(1)}>
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-3.5 w-3.5" /> Schedule Appointment
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {branchTechs.map((tech) => {
          const tAppts = dayAppts
            .filter((a) => a.technicianId === tech.id)
            .sort((a, b) => a.startTime.localeCompare(b.startTime));
          const leave = exceptions.find((e) => e.technicianId === tech.id && e.date === selectedDate);
          return (
            <Card key={tech.id} className="p-0 overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-border bg-surface-secondary/40 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-foreground truncate">{tech.name}</div>
                  <div className="text-[11px] text-muted-foreground">
                    <span className="tech-ref">{tech.techCode}</span> • {tech.workingStart}–{tech.workingEnd}
                  </div>
                </div>
                <StatusBadge status={leave ? leave.type : tech.availabilityStatus} />
              </div>
              <div className="p-3 space-y-2 flex-1">
                {leave ? (
                  <div className="text-xs rounded-md bg-[#C54A4A]/10 text-[#C54A4A] p-3">
                    Unavailable: {leave.type} — {leave.notes || 'New appointments blocked'}
                  </div>
                ) : tAppts.length === 0 ? (
                  <div className="text-xs text-muted-foreground py-6 text-center flex flex-col items-center gap-1">
                    <CalendarDays className="h-5 w-5 opacity-40" />
                    No appointments scheduled
                  </div>
                ) : (
                  tAppts.map((a) => {
                    const tkt = tktMap.get(a.ticketId);
                    return (
                      <div
                        key={a.id}
                        onClick={() => tkt && navigate(`/tickets/${tkt.id}`)}
                        className="rounded-md border border-border p-2.5 cursor-pointer hover:border-primary/50 transition-colors bg-card"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono font-semibold text-primary">
                            {a.startTime}–{a.endTime}
                          </span>
                          <StatusBadge status={a.status} />
                        </div>
                        <div className="text-xs font-medium text-foreground mt-1 truncate">
                          {tkt?.ticketNo || a.appointmentNo} — {custMap.get(a.customerId)}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {eqMap.get(a.equipmentId)} • {a.serviceCategoryName}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Schedule Service Appointment"
        subtitle="System validates technician availability, working hours, leave exceptions and 20m travel buffer."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Service Ticket" required className="sm:col-span-2">
            <Select value={form.ticketId} onChange={(e) => setForm({ ...form, ticketId: e.target.value })}>
              <option value="">Select ticket...</option>
              {tickets
                .filter((t) => !['Completed', 'Cancelled'].includes(t.status))
                .slice(0, 40)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.ticketNo} — {t.complaintCategory} ({t.status})
                  </option>
                ))}
            </Select>
          </Field>
          <Field label="Technician" required className="sm:col-span-2">
            <Select value={form.technicianId} onChange={(e) => setForm({ ...form, technicianId: e.target.value })}>
              <option value="">Select technician...</option>
              {branchTechs.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.techCode}) — {t.availabilityStatus}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Date" required>
            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Start">
              <Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
            </Field>
            <Field label="End">
              <Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
            </Field>
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Validate &amp; Confirm</Button>
        </div>
      </Modal>
    </div>
  );
}
