import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ShieldAlert, CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { logActivity } from '@/domain/notifications';
import { Button, Card, Field, Modal, PageHeader, StatusBadge, Textarea } from '@/components/ui/primitives';
import { toast } from 'sonner';

export function SafetyEscalationsPage() {
  const { activeRoleId } = useAppStore();
  const escalations = useLiveQuery(() => db.safetyEscalations.toArray(), []) || [];
  const tickets = useLiveQuery(() => db.serviceTickets.toArray(), []) || [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];

  const [reviewId, setReviewId] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const tktMap = new Map(tickets.map((t) => [t.id, t]));
  const eqMap = new Map(equipment.map((e) => [e.id, e]));

  const handleRelease = async () => {
    const esc = escalations.find((e) => e.id === reviewId);
    if (!esc || !notes.trim()) {
      toast.error('Please enter demonstration review notes.');
      return;
    }
    await db.transaction('rw', [db.safetyEscalations, db.serviceTickets], async () => {
      await db.safetyEscalations.update(esc.id, {
        status: 'Reviewed — Workflow Released',
        resolutionNotes: notes.trim(),
        reviewedAt: new Date().toISOString(),
        reviewedBy: activeRoleId,
      });
      await db.serviceTickets.update(esc.ticketId, {
        safetyEscalationActive: false,
        status: 'Quality Review',
      });
    });

    await logActivity({
      roleId: activeRoleId,
      branchId: esc.branchId,
      module: 'Safety Escalations',
      action: 'Recorded Specialist Demo Review',
      recordRef: esc.escalationNo,
      details: notes.trim(),
    });

    toast.success(`${esc.escalationNo} reviewed — ticket workflow released for Quality Review.`);
    setReviewId(null);
    setNotes('');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Safety Review & Stop-Work Escalations"
        subtitle="Demonstration workflow locking normal job completion until a specialist review record is logged. Local records do NOT prove physical hazard resolution."
      />

      <div className="space-y-3">
        {escalations.map((esc) => {
          const tkt = tktMap.get(esc.ticketId);
          const eq = eqMap.get(esc.equipmentId);
          const isOpen = esc.status === 'Open — Stop Work' || esc.status === 'Under Specialist Review';
          return (
            <Card key={esc.id} className={isOpen ? 'border-[#C54A4A]/40' : ''}>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <ShieldAlert className={`h-4 w-4 ${isOpen ? 'text-[#C54A4A]' : 'text-[#20814F]'}`} />
                    <span className="tech-ref font-bold">{esc.escalationNo}</span>
                    <StatusBadge status={esc.status} />
                  </div>
                  <div className="text-sm font-semibold">{esc.category} — {tkt?.ticketNo} ({eq?.equipmentId})</div>
                  <p className="text-xs text-muted-foreground">{esc.reason}</p>
                  {esc.resolutionNotes && (
                    <p className="text-xs text-[#20814F] mt-1">Review Notes: {esc.resolutionNotes}</p>
                  )}
                </div>
                {isOpen ? (
                  <Button size="sm" variant="danger" onClick={() => setReviewId(esc.id)}>
                    Record Specialist Review
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#20814F]">
                    <CheckCircle2 className="h-4 w-4" /> Released
                  </span>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={!!reviewId} onClose={() => setReviewId(null)} title="Record Specialist Review (Demo Workflow)">
        <p className="text-xs text-muted-foreground mb-3">
          Disclaimer: Recording this demonstration workflow note releases the software stop-work lock and does not constitute electrical, refrigerant, or safety certification.
        </p>
        <Field label="Specialist Review & Resolution Notes" required>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Enter demonstration review findings..." />
        </Field>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setReviewId(null)}>Cancel</Button>
          <Button onClick={handleRelease}>Record Review &amp; Release</Button>
        </div>
      </Modal>
    </div>
  );
}
