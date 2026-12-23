import { db } from '@/database/db';
import { ROLES, type RoleId } from '@/config/roles';
import { generateId } from '@/utils/format';

export async function logActivity(params: {
  roleId: RoleId;
  branchId: string;
  module: string;
  action: string;
  recordRef: string;
  details: string;
}) {
  const role = ROLES[params.roleId] || ROLES.admin;
  await db.activityLogs.add({
    id: generateId(),
    timestamp: new Date().toISOString(),
    userName: role.defaultUserName,
    roleName: role.name,
    branchId: params.branchId,
    module: params.module,
    action: params.action,
    recordRef: params.recordRef,
    details: params.details,
  });
}

export async function syncNotifications() {
  const existing = await db.notifications.toArray();
  const existingKeys = new Set(existing.map((n) => n.dedupKey));
  const now = new Date().toISOString();
  const toAdd = [];

  const openSafety = await db.safetyEscalations
    .filter((s) => s.status === 'Open — Stop Work' || s.status === 'Under Specialist Review')
    .toArray();
  for (const esc of openSafety) {
    const key = `safety:${esc.id}:${esc.status}`;
    if (!existingKeys.has(key)) {
      toAdd.push({
        id: generateId(),
        dedupKey: key,
        title: `Safety Review Required (${esc.escalationNo})`,
        message: `${esc.category} — Stop-work active pending specialist workflow review.`,
        category: 'Safety' as const,
        priority: 'High' as const,
        branchId: esc.branchId,
        linkPath: '/safety-escalations',
        read: false,
        createdAt: now,
      });
    }
  }

  const expiringContracts = await db.amcContracts
    .filter((c) => c.status === 'Expiring Soon')
    .toArray();
  for (const c of expiringContracts.slice(0, 8)) {
    const key = `amc-exp:${c.id}`;
    if (!existingKeys.has(key)) {
      toAdd.push({
        id: generateId(),
        dedupKey: key,
        title: `AMC Renewal Due (${c.contractNo})`,
        message: `${c.planNameSnapshot} expires on ${c.endDate}. Schedule renewal follow-up.`,
        category: 'AMC' as const,
        priority: 'Medium' as const,
        branchId: c.branchId,
        linkPath: '/amc/renewals',
        read: false,
        createdAt: now,
      });
    }
  }

  const parts = await db.spareParts.toArray();
  const balances = await db.stockBalances.toArray();
  const availMap = new Map<string, number>();
  for (const b of balances) {
    availMap.set(b.partId, (availMap.get(b.partId) || 0) + Math.max(0, b.physicalQty - b.allocatedQty - b.damagedQty));
  }
  for (const p of parts) {
    const avail = availMap.get(p.id) || 0;
    if (avail <= p.reorderLevel) {
      const key = `low-stock:${p.id}`;
      if (!existingKeys.has(key)) {
        toAdd.push({
          id: generateId(),
          dedupKey: key,
          title: `Low Spare Part Stock (${p.partCode})`,
          message: `${p.name} has ${avail} ${p.unit} available (reorder level: ${p.reorderLevel}).`,
          category: 'Inventory' as const,
          priority: avail === 0 ? ('High' as const) : ('Medium' as const),
          linkPath: '/inventory',
          read: false,
          createdAt: now,
        });
      }
    }
  }

  const unassigned = await db.serviceTickets
    .filter((t) => (t.status === 'New' || t.status === 'Awaiting Scheduling') && !t.assignedTechnicianId)
    .toArray();
  for (const t of unassigned.slice(0, 6)) {
    const key = `unassigned:${t.id}`;
    if (!existingKeys.has(key)) {
      toAdd.push({
        id: generateId(),
        dedupKey: key,
        title: `Unassigned Ticket (${t.ticketNo})`,
        message: `${t.complaintCategory} — awaiting technician dispatch assignment.`,
        category: 'Service' as const,
        priority: t.priority === 'Urgent Review' ? ('High' as const) : ('Medium' as const),
        branchId: t.branchId,
        linkPath: `/tickets/${t.id}`,
        read: false,
        createdAt: now,
      });
    }
  }

  if (toAdd.length > 0) {
    await db.notifications.bulkAdd(toAdd);
  }
}
