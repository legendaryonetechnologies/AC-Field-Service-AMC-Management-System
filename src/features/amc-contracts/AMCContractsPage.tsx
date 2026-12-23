import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { addDays, format } from 'date-fns';
import { ArrowLeft, Plus, CheckCircle2, RefreshCw, CalendarRange } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { generateMaintenanceObligations } from '@/domain/amc';
import { logActivity } from '@/domain/notifications';
import type { AMCContract } from '@/types/models';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, generateId } from '@/utils/format';
import { toast } from 'sonner';

export function AMCContractsPage({ filterExpiring = false }: { filterExpiring?: boolean }) {
  const { activeBranchId, activeRoleId } = useAppStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const contracts = useLiveQuery(() => db.amcContracts.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];
  const plans = useLiveQuery(() => db.amcPlans.toArray(), []) || [];
  const obligations = useLiveQuery(() => db.amcObligations.toArray(), []) || [];

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);

  const [form, setForm] = useState({
    customerId: '',
    planId: 'plan-plus',
    startDate: new Date().toISOString().slice(0, 10),
    selectedEqIds: [] as string[],
  });

  const filtered = useMemo(() => {
    return contracts.filter((c) => {
      if (activeBranchId !== 'ALL' && c.branchId !== activeBranchId) return false;
      if (filterExpiring && c.status !== 'Expiring Soon' && c.status !== 'Expired') return false;
      return true;
    });
  }, [contracts, activeBranchId, filterExpiring]);

  const custEquipment = useMemo(
    () => equipment.filter((e) => e.customerId === form.customerId),
    [equipment, form.customerId]
  );

  const columns: ColumnDef<AMCContract>[] = [
    {
      accessorKey: 'contractNo',
      header: 'Contract No',
      cell: ({ row }) => <span className="tech-ref font-semibold text-primary">{row.original.contractNo}</span>,
    },
    {
      id: 'customer',
      header: 'Customer',
      accessorFn: (r) => custMap.get(r.customerId) || '',
      cell: ({ row }) => <span className="font-medium text-xs">{custMap.get(row.original.customerId)}</span>,
    },
    { accessorKey: 'planNameSnapshot', header: 'Plan' },
    {
      id: 'units',
      header: 'Units',
      cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.coveredEquipmentIds.length}</span>,
    },
    {
      id: 'period',
      header: 'Period',
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.startDate} → {row.original.endDate}</span>,
    },
    {
      accessorKey: 'contractValue',
      header: 'Value',
      cell: ({ row }) => <span className="tabular-nums font-semibold">{formatCurrency(row.original.contractValue)}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
  ];

  const handleActivate = async () => {
    const cust = customers.find((c) => c.id === form.customerId);
    const plan = plans.find((p) => p.id === form.planId);
    if (!cust || !plan || form.selectedEqIds.length === 0) {
      toast.error('Select customer, AMC plan, and at least one AC unit.');
      return;
    }

    const contractId = generateId();
    const contractNo = `LEO-AMC-${String(contracts.length + 10).padStart(4, '0')}`;
    const endDate = format(addDays(new Date(form.startDate), 365), 'yyyy-MM-dd');
    const contractValue = plan.annualFeePerUnit * form.selectedEqIds.length;

    const newContract: AMCContract = {
      id: contractId,
      contractNo,
      customerId: cust.id,
      branchId: cust.branchId,
      planId: plan.id,
      planNameSnapshot: plan.name,
      startDate: form.startDate,
      endDate,
      frequency: plan.frequency,
      preventiveVisitsPerUnit: plan.preventiveVisitsPerUnit,
      labourCovered: plan.labourCovered,
      partsCovered: plan.partsCovered,
      exclusionsSnapshot: plan.exclusions,
      contractValue,
      invoicedAmount: contractValue,
      collectedAmount: 0,
      billingSchedule: form.selectedEqIds.length > 2 ? 'Quarterly' : 'Full Contract',
      accountManager: 'Anitha Velu — Demo',
      status: 'Active',
      coveredEquipmentIds: form.selectedEqIds,
      createdAt: new Date().toISOString().slice(0, 10),
    };

    const newObls = generateMaintenanceObligations({
      contract: newContract,
      equipmentList: equipment,
      existingObligations: obligations,
    });

    await db.transaction('rw', [db.amcContracts, db.amcObligations, db.equipment], async () => {
      await db.amcContracts.add(newContract);
      await db.amcObligations.bulkAdd(newObls);
      for (const eqId of form.selectedEqIds) {
        await db.equipment.update(eqId, { amcStatus: 'Active', activeAmcContractId: contractId });
      }
    });

    await logActivity({
      roleId: activeRoleId,
      branchId: cust.branchId,
      module: 'AMC Contracts',
      action: 'Activated Contract & Generated Schedule',
      recordRef: contractNo,
      details: `${form.selectedEqIds.length} units • ${newObls.length} equipment-level visits generated.`,
    });

    toast.success(`Contract ${contractNo} activated with ${newObls.length} maintenance obligations!`);
    setOpen(false);
    navigate(`/amc/contracts/${contractId}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={filterExpiring ? 'Expiring AMC Contracts' : 'AMC Contract Register'}
        subtitle="Multi-equipment Annual Maintenance Contracts with preserved plan snapshots and automatic recurring schedule generation."
        badge={`${filtered.length} contracts`}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Create AMC Contract
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search LEO-AMC-0001, customer, plan..."
        exportFilename="leo-amc-contracts"
        exportTitle="AMC Contracts"
        exportColumns={[
          { header: 'Contract No', key: 'contractNo' },
          { header: 'Customer', key: (r) => custMap.get(r.customerId) || '' },
          { header: 'Plan', key: 'planNameSnapshot' },
          { header: 'Units', key: (r) => r.coveredEquipmentIds.length },
          { header: 'Start', key: 'startDate' },
          { header: 'End', key: 'endDate' },
          { header: 'Value', key: 'contractValue' },
          { header: 'Status', key: 'status' },
        ]}
        onRowClick={(c) => navigate(`/amc/contracts/${c.id}`)}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Activate New AMC Contract" subtitle="Automatically generates equipment-level preventive maintenance obligations inside one transaction.">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Customer" required className="sm:col-span-2">
            <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value, selectedEqIds: [] })}>
              <option value="">Select customer...</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
            </Select>
          </Field>
          <Field label="AMC Plan" required>
            <Select value={form.planId} onChange={(e) => setForm({ ...form, planId: e.target.value })}>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — ₹{p.annualFeePerUnit}/unit ({p.preventiveVisitsPerUnit} visits)
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Start Date" required>
            <Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
          </Field>
          <div className="sm:col-span-2 space-y-2">
            <div className="text-xs font-medium text-foreground">Select Covered AC Equipment *</div>
            {custEquipment.length === 0 ? (
              <div className="text-xs text-muted-foreground p-3 rounded border border-border">
                Select a customer to view their registered AC units.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 border border-border rounded-md">
                {custEquipment.map((eq) => {
                  const checked = form.selectedEqIds.includes(eq.id);
                  return (
                    <label key={eq.id} className="flex items-center gap-2 text-xs p-1.5 rounded hover:bg-surface-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setForm({
                            ...form,
                            selectedEqIds: checked
                              ? form.selectedEqIds.filter((x) => x !== eq.id)
                              : [...form.selectedEqIds, eq.id],
                          })
                        }
                      />
                      <span className="tech-ref font-semibold text-primary">{eq.equipmentId}</span>
                      <span className="truncate">{eq.brandName} {eq.coolingCapacity}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleActivate}>Activate &amp; Generate Visits</Button>
        </div>
      </Modal>
    </div>
  );
}

export function AMCContractDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const contract = useLiveQuery(() => (id ? db.amcContracts.get(id) : undefined), [id]);
  const customer = useLiveQuery(() => (contract ? db.customers.get(contract.customerId) : undefined), [contract]);
  const obligations = useLiveQuery(() => (contract ? db.amcObligations.where('contractId').equals(contract.id).toArray() : []), [contract]) || [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];

  const eqMap = new Map(equipment.map((e) => [e.id, e]));

  if (!contract) {
    return (
      <Card className="p-8 text-center">
        <p className="text-muted-foreground">AMC Contract not found.</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate('/amc/contracts')}>Back to Contracts</Button>
      </Card>
    );
  }

  const consumedCount = obligations.filter((o) => o.entitlementConsumed).length;

  const completeVisit = async (oblId: string) => {
    const obl = obligations.find((o) => o.id === oblId);
    if (!obl || obl.entitlementConsumed) {
      toast.info('Entitlement already consumed for this visit.');
      return;
    }
    await db.amcObligations.update(oblId, {
      status: 'Completed',
      entitlementConsumed: true,
      completedDate: new Date().toISOString().slice(0, 10),
    });
    toast.success(`${obl.visitRef} completed — 1 equipment-level entitlement consumed.`);
  };

  const handleRenew = async () => {
    const newId = generateId();
    const newNo = `${contract.contractNo}-R`;
    const newStart = format(addDays(new Date(contract.endDate), 1), 'yyyy-MM-dd');
    const newEnd = format(addDays(new Date(newStart), 365), 'yyyy-MM-dd');
    const renewed: AMCContract = {
      ...contract,
      id: newId,
      contractNo: newNo,
      startDate: newStart,
      endDate: newEnd,
      status: 'Active',
      collectedAmount: 0,
      previousContractId: contract.id,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    const newObls = generateMaintenanceObligations({
      contract: renewed,
      equipmentList: equipment,
      existingObligations: await db.amcObligations.toArray(),
    });
    await db.transaction('rw', [db.amcContracts, db.amcObligations], async () => {
      await db.amcContracts.update(contract.id, { status: 'Renewed' });
      await db.amcContracts.add(renewed);
      await db.amcObligations.bulkAdd(newObls);
    });
    toast.success(`Renewed as ${newNo} preserving historical records!`);
    navigate(`/amc/contracts/${newId}`);
  };

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate('/amc/contracts')}>
        <ArrowLeft className="h-4 w-4" /> AMC Contracts
      </Button>

      <div className="panel-card p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="font-display text-2xl font-bold tech-ref">{contract.contractNo}</h1>
            <StatusBadge status={contract.status} />
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">
            {customer?.name} • {contract.planNameSnapshot} • {contract.startDate} → {contract.endDate}
          </p>
        </div>
        <Button size="sm" onClick={handleRenew}>
          <RefreshCw className="h-3.5 w-3.5" /> Renew Contract Period
        </Button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card><div className="text-xs text-muted-foreground">Covered Equipment</div><div className="kpi-value text-2xl font-bold mt-1">{contract.coveredEquipmentIds.length} units</div></Card>
        <Card><div className="text-xs text-muted-foreground">Entitlement Progress</div><div className="kpi-value text-2xl font-bold mt-1">{consumedCount} / {obligations.length}</div></Card>
        <Card><div className="text-xs text-muted-foreground">Contract Value</div><div className="kpi-value text-2xl font-bold mt-1">{formatCurrency(contract.contractValue)}</div></Card>
        <Card><div className="text-xs text-muted-foreground">Coverage Snapshot</div><div className="text-xs font-medium mt-2">{contract.labourCovered ? 'Labour ✓' : 'Labour ✕'} • {contract.partsCovered ? 'Parts ✓' : 'Parts Chargeable'}</div></Card>
      </div>

      <Card className="p-0 overflow-hidden">
        <div className="px-4 py-3 border-b border-border flex items-center gap-2">
          <CalendarRange className="h-4 w-4 text-primary" />
          <h3 className="font-display font-semibold text-sm">Equipment-Level Maintenance Obligations</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-secondary/60 border-b border-border uppercase text-muted-foreground text-[11px]">
              <tr>
                <th className="px-3.5 py-2.5">Visit Ref</th>
                <th className="px-3.5 py-2.5">Equipment</th>
                <th className="px-3.5 py-2.5">Period</th>
                <th className="px-3.5 py-2.5">Planned Date</th>
                <th className="px-3.5 py-2.5">Entitlement</th>
                <th className="px-3.5 py-2.5">Status</th>
                <th className="px-3.5 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {obligations.map((o) => {
                const eq = eqMap.get(o.equipmentId);
                return (
                  <tr key={o.id} className="table-row-hover">
                    <td className="px-3.5 py-2.5 tech-ref font-semibold">{o.visitRef}</td>
                    <td className="px-3.5 py-2.5"><span className="tech-ref text-primary">{eq?.equipmentId}</span> {eq?.brandName}</td>
                    <td className="px-3.5 py-2.5">{o.periodLabel}</td>
                    <td className="px-3.5 py-2.5">{formatDate(o.plannedDate)}</td>
                    <td className="px-3.5 py-2.5">{o.entitlementConsumed ? 'Consumed (1)' : 'Remaining'}</td>
                    <td className="px-3.5 py-2.5"><StatusBadge status={o.status} /></td>
                    <td className="px-3.5 py-2.5 text-right">
                      {!o.entitlementConsumed && (
                        <Button size="sm" variant="outline" onClick={() => completeVisit(o.id)}>
                          <CheckCircle2 className="h-3 w-3" /> Complete Visit
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
