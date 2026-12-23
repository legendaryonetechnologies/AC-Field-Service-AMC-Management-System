import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Kanban, List, ArrowRight, ShieldAlert, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import type { TicketStatus } from '@/types/models';
import { Button, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { logActivity } from '@/domain/notifications';
import { toast } from 'sonner';

const BOARD_COLUMNS: TicketStatus[] = [
  'New',
  'Awaiting Scheduling',
  'Technician Assigned',
  'Scheduled',
  'Inspection In Progress',
  'Awaiting Approval',
  'Awaiting Parts',
  'Service In Progress',
  'Safety Review Required',
  'Quality Review',
  'Completed',
];

export function CommandCentrePage() {
  const { activeBranchId, activeRoleId } = useAppStore();
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const navigate = useNavigate();

  const tickets = useLiveQuery(() => db.serviceTickets.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];
  const technicians = useLiveQuery(() => db.technicians.toArray(), []) || [];

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const eqMap = useMemo(() => new Map(equipment.map((e) => [e.id, e])), [equipment]);
  const techMap = useMemo(() => new Map(technicians.map((t) => [t.id, t.name])), [technicians]);

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (activeBranchId !== 'ALL' && t.branchId !== activeBranchId) return false;
      if (priorityFilter !== 'ALL' && t.priority !== priorityFilter) return false;
      return true;
    });
  }, [tickets, activeBranchId, priorityFilter]);

  const advanceTicket = async (ticketId: string, nextStatus: TicketStatus) => {
    const t = tickets.find((x) => x.id === ticketId);
    if (!t) return;
    if (t.safetyEscalationActive && nextStatus === 'Completed') {
      toast.error('Safety escalation active! Normal completion is blocked until specialist review is recorded.');
      return;
    }
    await db.serviceTickets.update(ticketId, {
      status: nextStatus,
      updatedAt: new Date().toISOString(),
      completedAt: nextStatus === 'Completed' ? new Date().toISOString() : t.completedAt,
    });
    await logActivity({
      roleId: activeRoleId,
      branchId: t.branchId,
      module: 'Command Centre',
      action: `Moved ticket to ${nextStatus}`,
      recordRef: t.ticketNo,
      details: `${t.status} → ${nextStatus}`,
    });
    toast.success(`${t.ticketNo} moved to ${nextStatus}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Service Command Centre"
        subtitle="Operational Kanban dispatch board across AC field service lifecycle stages."
        badge={`${filtered.length} tickets`}
        actions={
          <>
            <Select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="h-8 w-40 text-xs"
            >
              <option value="ALL">All Priorities</option>
              <option value="Standard">Standard</option>
              <option value="Priority">Priority</option>
              <option value="Urgent Review">Urgent Review</option>
            </Select>
            <div className="inline-flex rounded-md border border-border overflow-hidden">
              <button
                onClick={() => setViewMode('kanban')}
                className={`px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 ${
                  viewMode === 'kanban' ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground'
                }`}
              >
                <Kanban className="h-3.5 w-3.5" /> Board
              </button>
              <button
                onClick={() => setViewMode('table')}
                className={`px-3 py-1.5 text-xs font-medium flex items-center gap-1.5 ${
                  viewMode === 'table' ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground'
                }`}
              >
                <List className="h-3.5 w-3.5" /> List
              </button>
            </div>
            <Button size="sm" onClick={() => navigate('/service-requests')}>
              <Plus className="h-3.5 w-3.5" /> New Request
            </Button>
          </>
        }
      />

      {viewMode === 'kanban' ? (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {BOARD_COLUMNS.map((colStatus, colIdx) => {
            const colTickets = filtered.filter((t) => t.status === colStatus);
            const nextStatus = BOARD_COLUMNS[colIdx + 1];
            return (
              <div
                key={colStatus}
                className="w-[270px] shrink-0 rounded-lg border border-border bg-surface-secondary/50 flex flex-col max-h-[72vh]"
              >
                <div className="px-3 py-2.5 border-b border-border flex items-center justify-between gap-2 bg-card/80 rounded-t-lg">
                  <span className="text-xs font-semibold text-foreground truncate">{colStatus}</span>
                  <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-surface-secondary text-muted-foreground">
                    {colTickets.length}
                  </span>
                </div>
                <div className="p-2 space-y-2 overflow-y-auto flex-1">
                  {colTickets.length === 0 ? (
                    <div className="text-[11px] text-muted-foreground text-center py-6">No tickets</div>
                  ) : (
                    colTickets.map((t) => {
                      const eq = eqMap.get(t.equipmentId);
                      return (
                        <div
                          key={t.id}
                          className="panel-card p-3 space-y-2 hover:border-primary/50 transition-colors"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              onClick={() => navigate(`/tickets/${t.id}`)}
                              className="tech-ref font-semibold text-primary hover:underline"
                            >
                              {t.ticketNo}
                            </button>
                            <StatusBadge status={t.priority} />
                          </div>
                          <div className="text-xs font-medium text-foreground truncate">
                            {custMap.get(t.customerId) || 'Customer'}
                          </div>
                          <div className="text-[11px] text-muted-foreground truncate">
                            {eq ? `${eq.equipmentId} • ${eq.brandName} ${eq.coolingCapacity}` : 'AC Unit'}
                          </div>
                          <div className="text-[11px] text-foreground/90 bg-surface-secondary/60 rounded px-2 py-1">
                            {t.complaintCategory}
                          </div>
                          {t.safetyEscalationActive && (
                            <div className="flex items-center gap-1 text-[10px] font-semibold text-[#C54A4A]">
                              <ShieldAlert className="h-3 w-3" /> Stop-Work Review Active
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1 border-t border-border/70 text-[10px] text-muted-foreground">
                            <span className="truncate max-w-[140px]">
                              {t.assignedTechnicianId ? techMap.get(t.assignedTechnicianId) : 'Unassigned'}
                            </span>
                            {nextStatus && !t.safetyEscalationActive && (
                              <button
                                onClick={() => advanceTicket(t.id, nextStatus)}
                                className="inline-flex items-center gap-0.5 font-semibold text-primary hover:underline"
                                title={`Move to ${nextStatus}`}
                              >
                                Next <ArrowRight className="h-3 w-3" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="panel-card overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-surface-secondary/60 border-b border-border text-[11px] uppercase text-muted-foreground">
              <tr>
                <th className="px-3.5 py-2.5">Ticket</th>
                <th className="px-3.5 py-2.5">Customer</th>
                <th className="px-3.5 py-2.5">Equipment</th>
                <th className="px-3.5 py-2.5">Complaint</th>
                <th className="px-3.5 py-2.5">Technician</th>
                <th className="px-3.5 py-2.5">AMC</th>
                <th className="px-3.5 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.slice(0, 60).map((t) => (
                <tr
                  key={t.id}
                  onClick={() => navigate(`/tickets/${t.id}`)}
                  className="cursor-pointer table-row-hover"
                >
                  <td className="px-3.5 py-2.5 tech-ref font-semibold text-primary">{t.ticketNo}</td>
                  <td className="px-3.5 py-2.5">{custMap.get(t.customerId)}</td>
                  <td className="px-3.5 py-2.5 tech-ref">{eqMap.get(t.equipmentId)?.equipmentId}</td>
                  <td className="px-3.5 py-2.5">{t.complaintCategory}</td>
                  <td className="px-3.5 py-2.5">{t.assignedTechnicianId ? techMap.get(t.assignedTechnicianId) : 'Unassigned'}</td>
                  <td className="px-3.5 py-2.5"><StatusBadge status={t.amcCoverageStatus} /></td>
                  <td className="px-3.5 py-2.5"><StatusBadge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
