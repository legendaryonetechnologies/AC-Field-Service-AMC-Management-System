import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowLeft, Plus, ShieldAlert, CheckCircle2, ReceiptText, Calculator } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { evaluateAMCCoverage } from '@/domain/amc';
import { calculateServiceTotals } from '@/domain/finance';
import { logActivity } from '@/domain/notifications';
import type { ComplaintCategory, ServiceTicket, TicketPriority, TicketStatus } from '@/types/models';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { formatCurrency, formatDate, generateId } from '@/utils/format';
import { BRAND } from '@/config/brand';
import { toast } from 'sonner';

export function TicketsPage({ defaultOpenModal = false }: { defaultOpenModal?: boolean }) {
  const { activeBranchId, activeRoleId } = useAppStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(defaultOpenModal);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const tickets = useLiveQuery(() => db.serviceTickets.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];
  const locations = useLiveQuery(() => db.customerLocations.toArray(), []) || [];
  const technicians = useLiveQuery(() => db.technicians.toArray(), []) || [];
  const serviceCats = useLiveQuery(() => db.serviceCategories.toArray(), []) || [];
  const contracts = useLiveQuery(() => db.amcContracts.toArray(), []) || [];
  const obligations = useLiveQuery(() => db.amcObligations.toArray(), []) || [];

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const eqMap = useMemo(() => new Map(equipment.map((e) => [e.id, e])), [equipment]);
  const techMap = useMemo(() => new Map(technicians.map((t) => [t.id, t.name])), [technicians]);

  const [form, setForm] = useState({
    customerId: '',
    equipmentId: '',
    serviceCategoryId: 'svc-4',
    complaintCategory: 'Cooling Concern' as ComplaintCategory,
    priority: 'Standard' as TicketPriority,
    complaintDetails: '',
  });

  const filtered = useMemo(() => {
    return tickets.filter((t) => {
      if (activeBranchId !== 'ALL' && t.branchId !== activeBranchId) return false;
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      return true;
    });
  }, [tickets, activeBranchId, statusFilter]);

  const columns: ColumnDef<ServiceTicket>[] = [
    {
      accessorKey: 'ticketNo',
      header: 'Ticket No',
      cell: ({ row }) => <span className="tech-ref font-semibold text-primary">{row.original.ticketNo}</span>,
    },
    {
      id: 'customer',
      header: 'Customer',
      accessorFn: (r) => custMap.get(r.customerId) || '',
      cell: ({ row }) => <span className="font-medium text-xs">{custMap.get(row.original.customerId)}</span>,
    },
    {
      id: 'equipment',
      header: 'Equipment',
      accessorFn: (r) => eqMap.get(r.equipmentId)?.equipmentId || '',
      cell: ({ row }) => <span className="tech-ref text-xs">{eqMap.get(row.original.equipmentId)?.equipmentId}</span>,
    },
    { accessorKey: 'complaintCategory', header: 'Complaint' },
    {
      accessorKey: 'priority',
      header: 'Priority',
      cell: ({ row }) => <StatusBadge status={row.original.priority} />,
    },
    {
      id: 'technician',
      header: 'Technician',
      accessorFn: (r) => (r.assignedTechnicianId ? techMap.get(r.assignedTechnicianId) || '' : 'Unassigned'),
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.assignedTechnicianId ? techMap.get(row.original.assignedTechnicianId) : 'Unassigned'}
        </span>
      ),
    },
    {
      accessorKey: 'amcCoverageStatus',
      header: 'AMC Coverage',
      cell: ({ row }) => <StatusBadge status={row.original.amcCoverageStatus} />,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
  ];

  const handleCreate = async () => {
    const eq = equipment.find((e) => e.id === form.equipmentId);
    const cust = customers.find((c) => c.id === form.customerId);
    const svc = serviceCats.find((s) => s.id === form.serviceCategoryId) || serviceCats[0];
    if (!cust || !eq) {
      toast.error('Please select both a customer and a registered AC unit.');
      return;
    }
    const loc = locations.find((l) => l.id === eq.locationId);

    const cov = evaluateAMCCoverage({
      equipmentId: eq.id,
      serviceDate: new Date().toISOString().slice(0, 10),
      serviceCategory: svc,
      labourCharge: svc.defaultCharge,
      partsCharge: 0,
      contracts,
      obligations,
    });

    const isHazard = form.complaintCategory === 'Electrical Concern';
    const ticketNo = `LEO-SVC-${String(tickets.length + 101).padStart(4, '0')}`;
    const ticketId = generateId();

    await db.serviceTickets.add({
      id: ticketId,
      ticketNo,
      customerId: cust.id,
      locationId: eq.locationId,
      equipmentId: eq.id,
      branchId: eq.branchId,
      zoneId: loc?.zoneId || 'zn-erd-1',
      serviceCategoryId: svc.id,
      serviceCategoryName: svc.name,
      complaintCategory: form.complaintCategory,
      complaintDetails: form.complaintDetails || `Reported ${form.complaintCategory} on ${eq.equipmentId}`,
      priority: isHazard ? 'Urgent Review' : form.priority,
      status: isHazard ? 'Safety Review Required' : 'New',
      amcCoverageStatus: cov.status,
      amcContractId: eq.activeAmcContractId,
      warrantyEligible: eq.warrantyStatus === 'Active',
      approvedLabourCharge: svc.defaultCharge,
      approvedPartsCharge: 0,
      amcLabourAdjustment: cov.labourAdjustment,
      estimatedTotal: Math.max(0, svc.defaultCharge - cov.labourAdjustment),
      safetyEscalationActive: isHazard,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      slaTargetHours: 24,
    });

    if (isHazard) {
      await db.safetyEscalations.add({
        id: generateId(),
        escalationNo: `LEO-SAF-${Date.now().toString().slice(-3)}`,
        ticketId,
        equipmentId: eq.id,
        branchId: eq.branchId,
        technicianId: 'tech-1',
        escalationDate: new Date().toISOString().slice(0, 10),
        category: 'Reported Electrical Hazard',
        reason: 'Auto-flagged stop-work review due to reported electrical concern.',
        assignedManager: 'Meenakshi R. — Demo',
        status: 'Open — Stop Work',
      });
    }

    await logActivity({
      roleId: activeRoleId,
      branchId: eq.branchId,
      module: 'Service Tickets',
      action: 'Created Service Request',
      recordRef: ticketNo,
      details: `${cust.name} • ${eq.equipmentId} • AMC: ${cov.status}`,
    });

    toast.success(`Ticket ${ticketNo} created (AMC Coverage: ${cov.status})`);
    setOpen(false);
    navigate(`/tickets/${ticketId}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Service Requests & Tickets"
        subtitle="End-to-end AC service intake, AMC eligibility validation, dispatch tracking and billing handoff."
        badge={`${filtered.length} tickets`}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Service Request
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search LEO-SVC-0128, complaint, customer..."
        exportFilename="leo-service-tickets"
        exportTitle="Service Tickets Register"
        exportColumns={[
          { header: 'Ticket No', key: 'ticketNo' },
          { header: 'Customer', key: (r) => custMap.get(r.customerId) || '' },
          { header: 'Equipment', key: (r) => eqMap.get(r.equipmentId)?.equipmentId || '' },
          { header: 'Service', key: 'serviceCategoryName' },
          { header: 'Complaint', key: 'complaintCategory' },
          { header: 'Priority', key: 'priority' },
          { header: 'AMC Coverage', key: 'amcCoverageStatus' },
          { header: 'Status', key: 'status' },
        ]}
        toolbarExtra={
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 w-44 text-xs">
            <option value="ALL">All Statuses</option>
            <option value="New">New</option>
            <option value="Awaiting Scheduling">Awaiting Scheduling</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Awaiting Parts">Awaiting Parts</option>
            <option value="Awaiting Approval">Awaiting Approval</option>
            <option value="Safety Review Required">Safety Review Required</option>
            <option value="Completed">Completed</option>
          </Select>
        }
        onRowClick={(t) => navigate(`/tickets/${t.id}`)}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Create AC Service Request" subtitle="AMC coverage is automatically validated against active contracts upon creation.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Customer" required className="sm:col-span-2">
            <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value, equipmentId: '' })}>
              <option value="">Select customer...</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
            </Select>
          </Field>
          <Field label="Registered AC Unit" required className="sm:col-span-2">
            <Select value={form.equipmentId} onChange={(e) => setForm({ ...form, equipmentId: e.target.value })}>
              <option value="">Select equipment...</option>
              {equipment.filter((e) => !form.customerId || e.customerId === form.customerId).map((e) => (
                <option key={e.id} value={e.id}>{e.equipmentId} — {e.brandName} {e.category} ({e.amcStatus})</option>
              ))}
            </Select>
          </Field>
          <Field label="Service Category">
            <Select value={form.serviceCategoryId} onChange={(e) => setForm({ ...form, serviceCategoryId: e.target.value })}>
              {serviceCats.map((s) => <option key={s.id} value={s.id}>{s.name} (₹{s.defaultCharge})</option>)}
            </Select>
          </Field>
          <Field label="Complaint Category">
            <Select value={form.complaintCategory} onChange={(e) => setForm({ ...form, complaintCategory: e.target.value as ComplaintCategory })}>
              <option>Cooling Concern</option>
              <option>AC Not Starting</option>
              <option>Water Leakage</option>
              <option>Unusual Noise</option>
              <option>Unusual Odour</option>
              <option>Airflow Concern</option>
              <option>Scheduled Maintenance</option>
              <option>Electrical Concern</option>
            </Select>
          </Field>
          <Field label="Priority">
            <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as TicketPriority })}>
              <option>Standard</option>
              <option>Priority</option>
              <option>Urgent Review</option>
            </Select>
          </Field>
          <Field label="Complaint Details" className="sm:col-span-2">
            <Textarea value={form.complaintDetails} onChange={(e) => setForm({ ...form, complaintDetails: e.target.value })} placeholder="Describe reported issue (avoid sensitive data)..." />
          </Field>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Create Ticket</Button>
        </div>
      </Modal>
    </div>
  );
}

export function TicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { activeRoleId } = useAppStore();

  const ticket = useLiveQuery(() => (id ? db.serviceTickets.get(id) : undefined), [id]);
  const customer = useLiveQuery(() => (ticket ? db.customers.get(ticket.customerId) : undefined), [ticket]);
  const location = useLiveQuery(() => (ticket ? db.customerLocations.get(ticket.locationId) : undefined), [ticket]);
  const eq = useLiveQuery(() => (ticket ? db.equipment.get(ticket.equipmentId) : undefined), [ticket]);
  const tech = useLiveQuery(() => (ticket?.assignedTechnicianId ? db.technicians.get(ticket.assignedTechnicianId) : undefined), [ticket]);
  const existingInv = useLiveQuery(() => (ticket ? db.invoices.where('ticketId').equals(ticket.id).first() : undefined), [ticket]);

  if (!ticket) {
    return (
      <Card className="p-8 text-center">
        <p className="text-muted-foreground">Service ticket not found.</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate('/tickets')}>Back to Tickets</Button>
      </Card>
    );
  }

  const billing = calculateServiceTotals({
    approvedLabour: ticket.approvedLabourCharge,
    approvedParts: ticket.approvedPartsCharge,
    amcLabourAdjustment: ticket.amcLabourAdjustment,
    taxRatePercent: 18,
  });

  const handleStatusChange = async (next: TicketStatus) => {
    if (ticket.safetyEscalationActive && next === 'Completed') {
      toast.error('Blocked: Safety escalation active. Resolve in Safety Escalations first.');
      return;
    }
    await db.serviceTickets.update(ticket.id, {
      status: next,
      updatedAt: new Date().toISOString(),
      completedAt: next === 'Completed' ? new Date().toISOString() : ticket.completedAt,
    });
    await logActivity({
      roleId: activeRoleId,
      branchId: ticket.branchId,
      module: 'Service Tickets',
      action: `Status updated to ${next}`,
      recordRef: ticket.ticketNo,
      details: `${ticket.status} → ${next}`,
    });
    toast.success(`Ticket ${ticket.ticketNo} updated to ${next}`);
  };

  const handleGenerateInvoice = async () => {
    if (existingInv) {
      toast.info(`Invoice ${existingInv.invoiceNo} already exists for this ticket.`);
      navigate('/service-invoices');
      return;
    }
    const invNo = `LEO-INV-${Date.now().toString().slice(-4)}`;
    await db.invoices.add({
      id: generateId(),
      invoiceNo: invNo,
      invoiceKind: 'Service',
      customerId: ticket.customerId,
      branchId: ticket.branchId,
      ticketId: ticket.id,
      equipmentId: ticket.equipmentId,
      issueDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
      lines: [
        { description: `${ticket.serviceCategoryName} (Labour)`, type: 'Labour', qty: 1, unitPrice: billing.approvedLabour, total: billing.approvedLabour },
        ...(billing.approvedParts > 0 ? [{ description: 'Approved Spare Parts (Demo)', type: 'Spare Part' as const, qty: 1, unitPrice: billing.approvedParts, total: billing.approvedParts }] : []),
        ...(billing.amcLabourAdjustment > 0 ? [{ description: 'AMC Labour Coverage Adjustment', type: 'Adjustment' as const, qty: 1, unitPrice: -billing.amcLabourAdjustment, total: -billing.amcLabourAdjustment }] : []),
      ],
      subtotal: billing.approvedLabour + billing.approvedParts,
      discount: 0,
      amcAdjustment: billing.amcLabourAdjustment,
      taxRate: 18,
      taxAmount: billing.taxAmount,
      totalAmount: billing.totalPayable,
      paidAmount: 0,
      balanceAmount: billing.totalPayable,
      status: 'Unpaid',
      notes: BRAND.invoiceDisclaimer,
    });
    toast.success(`Invoice ${invNo} generated (${formatCurrency(billing.totalPayable)})`);
    navigate('/service-invoices');
  };

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate('/tickets')}>
        <ArrowLeft className="h-4 w-4" /> All Tickets
      </Button>

      <div className="panel-card p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display text-2xl font-bold tech-ref">{ticket.ticketNo}</h1>
            <StatusBadge status={ticket.status} />
            <StatusBadge status={ticket.priority} />
            <StatusBadge status={`AMC: ${ticket.amcCoverageStatus}`} />
          </div>
          <p className="text-sm text-muted-foreground">
            {ticket.complaintCategory} • {ticket.serviceCategoryName} • Created {formatDate(ticket.createdAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/dispatch')}>Assign Tech</Button>
          <Button variant="secondary" size="sm" onClick={handleGenerateInvoice}>
            <ReceiptText className="h-3.5 w-3.5" /> {existingInv ? 'View Invoice' : 'Generate Invoice'}
          </Button>
          <Button size="sm" onClick={() => handleStatusChange('Completed')}>
            <CheckCircle2 className="h-3.5 w-3.5" /> Mark Completed
          </Button>
        </div>
      </div>

      {ticket.safetyEscalationActive && (
        <div className="rounded-lg border border-[#C54A4A]/40 bg-[#C54A4A]/10 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-[#C54A4A] font-medium">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            Stop-Work Safety Escalation active! Normal completion is blocked until manager workflow review is recorded.
          </div>
          <Button size="sm" variant="danger" onClick={() => navigate('/safety-escalations')}>Review Escalation</Button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 space-y-4">
          <h3 className="font-display font-semibold text-base">Service Context &amp; Equipment</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-md bg-surface-secondary/50 p-3">
              <div className="text-xs text-muted-foreground">Customer</div>
              <div className="font-semibold mt-0.5">{customer?.name}</div>
              <div className="text-xs text-muted-foreground">{location?.siteName} • {location?.address}</div>
            </div>
            <div className="rounded-md bg-surface-secondary/50 p-3">
              <div className="text-xs text-muted-foreground">Equipment</div>
              <div className="font-semibold mt-0.5 tech-ref text-primary cursor-pointer hover:underline" onClick={() => eq && navigate(`/equipment/${eq.id}`)}>
                {eq?.equipmentId} — {eq?.brandName}
              </div>
              <div className="text-xs text-muted-foreground">{eq?.category} • {eq?.coolingCapacity} • SN: {eq?.serialRef}</div>
            </div>
            <div className="rounded-md bg-surface-secondary/50 p-3">
              <div className="text-xs text-muted-foreground">Assigned Technician</div>
              <div className="font-semibold mt-0.5">{tech?.name || 'Unassigned'}</div>
              <div className="text-xs text-muted-foreground">{ticket.scheduledDate ? `${ticket.scheduledDate} ${ticket.scheduledStart}–${ticket.scheduledEnd}` : 'Not scheduled'}</div>
            </div>
            <div className="rounded-md bg-surface-secondary/50 p-3">
              <div className="text-xs text-muted-foreground">Reported Issue</div>
              <div className="font-medium mt-0.5">{ticket.complaintDetails}</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-border">
            <span className="text-xs text-muted-foreground self-center mr-2">Quick Status Transition:</span>
            {(['Inspection In Progress', 'Awaiting Approval', 'Awaiting Parts', 'Service In Progress', 'Quality Review'] as TicketStatus[]).map((st) => (
              <Button key={st} size="sm" variant={ticket.status === st ? 'primary' : 'outline'} onClick={() => handleStatusChange(st)}>
                {st}
              </Button>
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <h3 className="font-display font-semibold text-base flex items-center gap-2">
            <Calculator className="h-4 w-4 text-primary" /> Coverage &amp; Billing Fixture
          </h3>
          <div className="text-xs space-y-2 divide-y divide-border">
            <div className="flex justify-between pt-1">
              <span className="text-muted-foreground">Approved Labour Charge</span>
              <span className="tabular-nums font-medium">{formatCurrency(billing.approvedLabour)}</span>
            </div>
            <div className="flex justify-between pt-2">
              <span className="text-muted-foreground">Approved Spare Part Charge</span>
              <span className="tabular-nums font-medium">{formatCurrency(billing.approvedParts)}</span>
            </div>
            <div className="flex justify-between pt-2 text-[#218B72]">
              <span>AMC Labour Coverage Adjustment</span>
              <span className="tabular-nums font-semibold">-{formatCurrency(billing.amcLabourAdjustment)}</span>
            </div>
            <div className="flex justify-between pt-2 font-semibold text-foreground">
              <span>Subtotal Payable Before Demo Taxes</span>
              <span className="tabular-nums">{formatCurrency(billing.subtotalBeforeTax)}</span>
            </div>
            <div className="flex justify-between pt-2 text-muted-foreground">
              <span>Demonstration Tax (18%)</span>
              <span className="tabular-nums">{formatCurrency(billing.taxAmount)}</span>
            </div>
            <div className="flex justify-between pt-2 text-sm font-bold text-primary">
              <span>Total Payable (Demo)</span>
              <span className="tabular-nums">{formatCurrency(billing.totalPayable)}</span>
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground pt-2 border-t border-border">
            {BRAND.invoiceDisclaimer}. Calculations derive deterministically from approved scope and active AMC coverage snapshot.
          </p>
        </Card>
      </div>
    </div>
  );
}
