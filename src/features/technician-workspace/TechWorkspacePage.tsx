import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Smartphone, MapPin, AirVent, CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { db } from '@/database/db';
import { Button, Card, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { toast } from 'sonner';

export function TechWorkspacePage() {
  const technicians = useLiveQuery(() => db.technicians.toArray(), []) || [];
  const tickets = useLiveQuery(() => db.serviceTickets.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const locations = useLiveQuery(() => db.customerLocations.toArray(), []) || [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];

  const [selectedTechId, setSelectedTechId] = useState('tech-1');

  const assignedJobs = useMemo(
    () =>
      tickets
        .filter((t) => t.assignedTechnicianId === selectedTechId && !['Cancelled'].includes(t.status))
        .slice(0, 12),
    [tickets, selectedTechId]
  );

  const custMap = new Map(customers.map((c) => [c.id, c]));
  const locMap = new Map(locations.map((l) => [l.id, l]));
  const eqMap = new Map(equipment.map((e) => [e.id, e]));

  const updateJobStatus = async (ticketId: string, status: typeof tickets[number]['status'], label: string) => {
    const t = tickets.find((x) => x.id === ticketId);
    if (!t) return;
    if (t.safetyEscalationActive && status === 'Completed') {
      toast.error('Blocked: Safety escalation active. Manager review required first.');
      return;
    }
    await db.serviceTickets.update(ticketId, {
      status,
      updatedAt: new Date().toISOString(),
      completedAt: status === 'Completed' ? new Date().toISOString() : t.completedAt,
    });
    toast.success(`${t.ticketNo}: ${label} (Demo manual event)`);
  };

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <PageHeader
        title="Field Technician Mobile Workspace"
        subtitle="Simulated mobile field view — manually recorded events only (no live GPS or tracking)."
        badge="Mobile Preview"
        actions={
          <Select
            value={selectedTechId}
            onChange={(e) => setSelectedTechId(e.target.value)}
            className="h-9 w-56 text-xs"
          >
            {technicians.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.techCode})
              </option>
            ))}
          </Select>
        }
      />

      <div className="space-y-3">
        {assignedJobs.length === 0 ? (
          <Card className="text-center py-10 text-muted-foreground">
            <Smartphone className="h-8 w-8 mx-auto mb-2 opacity-40" />
            No active jobs assigned to this technician.
          </Card>
        ) : (
          assignedJobs.map((job) => {
            const cust = custMap.get(job.customerId);
            const loc = locMap.get(job.locationId);
            const eq = eqMap.get(job.equipmentId);
            return (
              <Card key={job.id} className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="tech-ref font-bold text-primary">{job.ticketNo}</span>
                      <StatusBadge status={job.priority} />
                    </div>
                    <h3 className="font-semibold text-base mt-0.5">{cust?.name || 'Customer'}</h3>
                  </div>
                  <StatusBadge status={job.status} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted-foreground bg-surface-secondary/50 rounded-md p-3">
                  <div className="flex items-start gap-2">
                    <MapPin className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                    <span>{loc?.siteName} — {loc?.address}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <AirVent className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                    <span>{eq?.equipmentId} • {eq?.brandName} {eq?.category} ({eq?.coolingCapacity})</span>
                  </div>
                </div>

                <div className="text-xs">
                  <span className="font-semibold text-foreground">Reported Complaint:</span>{' '}
                  <span className="text-muted-foreground">{job.complaintCategory} — {job.complaintDetails}</span>
                </div>

                <div className="flex items-center gap-2 text-[11px]">
                  <StatusBadge status={`AMC: ${job.amcCoverageStatus}`} />
                  {job.scheduledStart && (
                    <span className="inline-flex items-center gap-1 text-muted-foreground">
                      <Clock className="h-3 w-3" /> {job.scheduledDate} {job.scheduledStart}–{job.scheduledEnd}
                    </span>
                  )}
                </div>

                {job.safetyEscalationActive && (
                  <div className="text-xs rounded bg-[#C54A4A]/10 text-[#C54A4A] p-2 flex items-center gap-1.5 font-medium">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    Safety stop-work active — completion blocked pending specialist review.
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
                  <Button size="sm" variant="secondary" onClick={() => updateJobStatus(job.id, 'Arrived — Demo', 'Arrival recorded')}>
                    Record Arrival
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => updateJobStatus(job.id, 'Inspection In Progress', 'Inspection started')}>
                    Start Inspection
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => updateJobStatus(job.id, 'Awaiting Parts', 'Marked awaiting parts')}>
                    Request Part
                  </Button>
                  <Button size="sm" onClick={() => updateJobStatus(job.id, 'Completed', 'Job marked completed')}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
