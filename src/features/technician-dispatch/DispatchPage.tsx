import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Navigation, CheckCircle2, AlertCircle } from 'lucide-react';
import { db } from '@/database/db';
import { recommendTechnicians } from '@/domain/scheduling';
import { logActivity } from '@/domain/notifications';
import { useAppStore } from '@/stores/useAppStore';
import { Button, Card, Field, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { generateId } from '@/utils/format';
import { toast } from 'sonner';

export function DispatchPage() {
  const { activeBranchId, activeRoleId } = useAppStore();
  const tickets = useLiveQuery(() => db.serviceTickets.toArray(), []) || [];
  const technicians = useLiveQuery(() => db.technicians.toArray(), []) || [];
  const zones = useLiveQuery(() => db.serviceZones.toArray(), []) || [];
  const appointments = useLiveQuery(() => db.appointments.toArray(), []) || [];
  const exceptions = useLiveQuery(() => db.availabilityExceptions.toArray(), []) || [];
  const serviceCats = useLiveQuery(() => db.serviceCategories.toArray(), []) || [];

  const openTickets = useMemo(
    () =>
      tickets.filter(
        (t) => !['Completed', 'Cancelled'].includes(t.status) && (activeBranchId === 'ALL' || t.branchId === activeBranchId)
      ),
    [tickets, activeBranchId]
  );

  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('14:00');
  const [duration, setDuration] = useState(60);

  const selectedTicket = openTickets.find((t) => t.id === selectedTicketId) || openTickets[0];
  const requiredSkill = useMemo(() => {
    const svc = serviceCats.find((s) => s.id === selectedTicket?.serviceCategoryId);
    return svc?.requiredSkill || 'Split AC Maintenance';
  }, [selectedTicket, serviceCats]);

  const recommendations = useMemo(() => {
    if (!selectedTicket) return [];
    return recommendTechnicians({
      ticket: selectedTicket,
      requiredSkill,
      date,
      startTime,
      durationMinutes: duration,
      technicians,
      zones,
      appointments,
      exceptions,
    });
  }, [selectedTicket, requiredSkill, date, startTime, duration, technicians, zones, appointments, exceptions]);

  const handleAssign = async (techId: string, techName: string, slot: string) => {
    if (!selectedTicket) return;
    const [s, e] = slot.split('–');
    await db.transaction('rw', [db.appointments, db.serviceTickets], async () => {
      await db.appointments.add({
        id: generateId(),
        appointmentNo: `LEO-APT-${Date.now().toString().slice(-4)}`,
        ticketId: selectedTicket.id,
        customerId: selectedTicket.customerId,
        locationId: selectedTicket.locationId,
        equipmentId: selectedTicket.equipmentId,
        branchId: selectedTicket.branchId,
        zoneId: selectedTicket.zoneId,
        technicianId: techId,
        serviceCategoryName: selectedTicket.serviceCategoryName,
        date,
        startTime: s,
        endTime: e,
        travelBufferMinutes: 20,
        status: 'Scheduled',
      });
      await db.serviceTickets.update(selectedTicket.id, {
        assignedTechnicianId: techId,
        scheduledDate: date,
        scheduledStart: s,
        scheduledEnd: e,
        status: 'Technician Assigned',
        updatedAt: new Date().toISOString(),
      });
    });

    await logActivity({
      roleId: activeRoleId,
      branchId: selectedTicket.branchId,
      module: 'Technician Dispatch',
      action: 'Assigned Recommended Technician',
      recordRef: selectedTicket.ticketNo,
      details: `${techName} scheduled ${date} ${slot}`,
    });

    toast.success(`${techName} assigned to ${selectedTicket.ticketNo} (${slot})`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Smart Technician Dispatch Engine"
        subtitle="Deterministic recommendation engine validating branch, service zone travel buffer, skill match, leave exceptions, and schedule overlaps. (No live GPS tracking)"
      />

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Field label="Target Service Ticket" className="md:col-span-2">
            <Select
              value={selectedTicket?.id || ''}
              onChange={(e) => setSelectedTicketId(e.target.value)}
            >
              {openTickets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.ticketNo} — {t.complaintCategory} ({t.status})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Preferred Date">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Start Time">
              <Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </Field>
            <Field label="Mins">
              <Select value={String(duration)} onChange={(e) => setDuration(Number(e.target.value))}>
                <option value="60">60m</option>
                <option value="90">90m</option>
                <option value="120">120m</option>
              </Select>
            </Field>
          </div>
        </div>
        {selectedTicket && (
          <div className="mt-3 pt-3 border-t border-border text-xs text-muted-foreground flex flex-wrap gap-x-6 gap-y-1">
            <span>Required Skill: <strong className="text-foreground">{requiredSkill}</strong></span>
            <span>Zone: <strong className="text-foreground">{zones.find((z) => z.id === selectedTicket.zoneId)?.name || 'Zone'}</strong></span>
            <span>Priority: <StatusBadge status={selectedTicket.priority} /></span>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map((rec) => (
          <Card key={rec.technician.id} className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="font-semibold text-base text-foreground">{rec.technician.name}</div>
                <div className="text-xs text-muted-foreground">
                  <span className="tech-ref">{rec.technician.techCode}</span> • {rec.existingJobsToday} jobs / {rec.existingHoursToday}h on {date}
                </div>
              </div>
              <div className="text-right">
                <div className="kpi-value text-xl font-bold text-primary">{rec.score}</div>
                <div className="text-[10px] text-muted-foreground uppercase">Match Score</div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              <StatusBadge status={rec.available ? 'Slot Available' : 'Conflict Detected'} />
              {rec.zoneMatch && <StatusBadge status="Zone Match" />}
              {rec.skillMatch && <StatusBadge status="Skill Match" />}
            </div>

            <ul className="space-y-1 text-xs text-muted-foreground">
              {rec.explanation.map((line, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  {rec.available ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#20814F] shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5 text-[#C54A4A] shrink-0 mt-0.5" />
                  )}
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 border-t border-border flex justify-between items-center">
              <span className="text-xs font-mono text-foreground">{rec.suggestedSlot}</span>
              <Button
                size="sm"
                disabled={!rec.available}
                onClick={() => handleAssign(rec.technician.id, rec.technician.name, rec.suggestedSlot)}
              >
                <Navigation className="h-3.5 w-3.5" /> Confirm Assignment
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
