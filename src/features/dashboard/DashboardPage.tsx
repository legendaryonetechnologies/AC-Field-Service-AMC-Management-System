import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Ticket,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileSignature,
  AirVent,
  CalendarClock,
  Wallet,
  TrendingUp,
  Plus,
  Download,
  ShieldAlert,
  Wrench,
  Package,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { calculateProfitabilitySummary } from '@/domain/finance';
import { calculateInventoryValuation } from '@/domain/inventory';
import { Button, Card, KpiCard, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatCurrencyCompact, formatDate } from '@/utils/format';
import { exportToPdf } from '@/utils/export';
import { toast } from 'sonner';

const CHART_COLORS = ['#087F9C', '#34A98B', '#223B5B', '#5576B8', '#B97C24', '#8069B6', '#C1743B'];

export function DashboardPage() {
  const { activeBranchId } = useAppStore();
  const navigate = useNavigate();

  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const tickets = useLiveQuery(() => db.serviceTickets.toArray(), []) || [];
  const appointments = useLiveQuery(() => db.appointments.toArray(), []) || [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];
  const contracts = useLiveQuery(() => db.amcContracts.toArray(), []) || [];
  const obligations = useLiveQuery(() => db.amcObligations.toArray(), []) || [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const parts = useLiveQuery(() => db.spareParts.toArray(), []) || [];
  const balances = useLiveQuery(() => db.stockBalances.toArray(), []) || [];
  const movements = useLiveQuery(() => db.stockMovements.toArray(), []) || [];
  const techExpenses = useLiveQuery(() => db.technicianExpenses.toArray(), []) || [];
  const opExpenses = useLiveQuery(() => db.operatingExpenses.toArray(), []) || [];
  const safetyEsc = useLiveQuery(() => db.safetyEscalations.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const technicians = useLiveQuery(() => db.technicians.toArray(), []) || [];

  const todayStr = new Date().toISOString().slice(0, 10);

  const scoped = useMemo(() => {
    const byBranch = <T extends { branchId?: string }>(arr: T[]) =>
      activeBranchId === 'ALL' ? arr : arr.filter((i) => i.branchId === activeBranchId);
    return {
      tickets: byBranch(tickets),
      appointments: byBranch(appointments),
      equipment: byBranch(equipment),
      contracts: byBranch(contracts),
      obligations: byBranch(obligations),
      invoices: byBranch(invoices),
      techExpenses: byBranch(techExpenses),
      opExpenses: byBranch(opExpenses),
      safetyEsc: byBranch(safetyEsc),
      technicians: byBranch(technicians),
    };
  }, [activeBranchId, tickets, appointments, equipment, contracts, obligations, invoices, techExpenses, opExpenses, safetyEsc, technicians]);

  const branchLabel =
    activeBranchId === 'ALL'
      ? 'All Branches — Tamil Nadu Network'
      : branches.find((b) => b.id === activeBranchId)?.name || 'Selected Branch';

  const metrics = useMemo(() => {
    const pendingTickets = scoped.tickets.filter((t) => !['Completed', 'Cancelled'].includes(t.status));
    const completedJobs = scoped.tickets.filter((t) => t.status === 'Completed');
    const awaitingParts = scoped.tickets.filter((t) => t.status === 'Awaiting Parts');
    const awaitingApproval = scoped.tickets.filter((t) => t.status === 'Awaiting Approval');
    const unassigned = scoped.tickets.filter((t) => !t.assignedTechnicianId && !['Completed', 'Cancelled'].includes(t.status));
    const todayAppts = scoped.appointments.filter((a) => a.date === todayStr && a.status !== 'Cancelled');
    const activeAmc = scoped.contracts.filter((c) => c.status === 'Active' || c.status === 'Expiring Soon');
    const expiringAmc = scoped.contracts.filter((c) => c.status === 'Expiring Soon');
    const coveredUnits = new Set(activeAmc.flatMap((c) => c.coveredEquipmentIds)).size;
    const upcomingVisits = scoped.obligations.filter((o) => o.status === 'Upcoming' || o.status === 'Scheduling Pending');
    const overdueVisits = scoped.obligations.filter((o) => o.status === 'Missed');
    const completedVisits = scoped.obligations.filter((o) => o.entitlementConsumed);
    const openSafety = scoped.safetyEsc.filter((s) => s.status === 'Open — Stop Work' || s.status === 'Under Specialist Review');

    const fin = calculateProfitabilitySummary({
      invoices: scoped.invoices,
      contracts: scoped.contracts,
      obligations: scoped.obligations,
      stockMovements: movements,
      techExpenses: scoped.techExpenses,
      operatingExpenses: scoped.opExpenses,
    });

    const invVal = calculateInventoryValuation(parts, balances);

    return {
      pendingTickets,
      completedJobs,
      awaitingParts,
      awaitingApproval,
      unassigned,
      todayAppts,
      activeAmc,
      expiringAmc,
      coveredUnits,
      upcomingVisits,
      overdueVisits,
      completedVisits,
      openSafety,
      fin,
      lowStock: invVal.lowStockParts,
    };
  }, [scoped, todayStr, movements, parts, balances]);

  const complaintDist = useMemo(() => {
    const map = new Map<string, number>();
    scoped.tickets.forEach((t) => map.set(t.complaintCategory, (map.get(t.complaintCategory) || 0) + 1));
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [scoped.tickets]);

  const brandActivity = useMemo(() => {
    const map = new Map<string, number>();
    scoped.equipment.forEach((e) => map.set(e.brandName, (map.get(e.brandName) || 0) + 1));
    return Array.from(map.entries())
      .map(([name, units]) => ({ name, units }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 7);
  }, [scoped.equipment]);

  const monthlyTrend = useMemo(() => {
    const months = ['Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((m, i) => ({
      month: m,
      requests: Math.max(12, Math.round(scoped.tickets.length * (0.14 + i * 0.03))),
      completed: Math.max(10, Math.round(metrics.completedJobs.length * (0.15 + i * 0.03))),
      amcVisits: Math.max(8, Math.round(metrics.completedVisits.length * (0.16 + i * 0.025))),
    }));
  }, [scoped.tickets.length, metrics.completedJobs.length, metrics.completedVisits.length]);

  const branchPerf = useMemo(() => {
    return branches.map((b) => ({
      branch: b.code,
      tickets: tickets.filter((t) => t.branchId === b.id).length,
      contracts: contracts.filter((c) => c.branchId === b.id && c.status === 'Active').length,
      revenue: Math.round(
        invoices
          .filter((i) => i.branchId === b.id && i.status !== 'Cancelled')
          .reduce((s, i) => s + i.paidAmount, 0) / 1000
      ),
    }));
  }, [branches, tickets, contracts, invoices]);

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const techMap = useMemo(() => new Map(technicians.map((t) => [t.id, t.name])), [technicians]);

  const handleDownloadSummary = async () => {
    const summaryRows = [
      { metric: 'Active Branch Scope', value: branchLabel },
      { metric: 'Pending Service Tickets', value: metrics.pendingTickets.length },
      { metric: 'Completed Service Jobs', value: metrics.completedJobs.length },
      { metric: "Today's Appointments", value: metrics.todayAppts.length },
      { metric: 'Active AMC Contracts', value: metrics.activeAmc.length },
      { metric: 'AMC Covered AC Units', value: metrics.coveredUnits },
      { metric: 'Contracts Expiring Soon', value: metrics.expiringAmc.length },
      { metric: 'Service Revenue (Net)', value: formatCurrency(metrics.fin.serviceRevenue) },
      { metric: 'AMC Billed Value', value: formatCurrency(metrics.fin.amcBilled) },
      { metric: 'Total Collected', value: formatCurrency(metrics.fin.totalCollected) },
      { metric: 'Outstanding Receivables', value: formatCurrency(metrics.fin.totalReceivables) },
      { metric: 'Gross Service Contribution (Demo)', value: formatCurrency(metrics.fin.grossContribution) },
    ];
    await exportToPdf(
      'leo-climatecare-summary',
      'Climate Service Executive Summary',
      [
        { header: 'Operational Metric', key: 'metric' },
        { header: 'Current Value', key: 'value' },
      ],
      summaryRows,
      `Branch: ${branchLabel} • Date: ${formatDate(todayStr)}`
    );
    toast.success('Summary PDF downloaded');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Climate Service Overview"
        subtitle={`${branchLabel} • Business Date: ${formatDate(todayStr)}`}
        badge="Live IndexedDB"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleDownloadSummary}>
              <Download className="h-3.5 w-3.5" /> Download Summary
            </Button>
            <Button variant="secondary" size="sm" onClick={() => navigate('/amc/contracts')}>
              <FileSignature className="h-3.5 w-3.5" /> Create AMC Contract
            </Button>
            <Button size="sm" onClick={() => navigate('/service-requests')}>
              <Plus className="h-3.5 w-3.5" /> New Service Request
            </Button>
          </>
        }
      />

      {metrics.openSafety.length > 0 && (
        <div
          onClick={() => navigate('/safety-escalations')}
          className="cursor-pointer rounded-lg border border-[#C54A4A]/40 bg-[#C54A4A]/10 px-4 py-3 flex items-center justify-between gap-3 hover:bg-[#C54A4A]/15 transition-colors"
        >
          <div className="flex items-center gap-3 min-w-0">
            <ShieldAlert className="h-5 w-5 text-[#C54A4A] shrink-0" />
            <div className="text-sm min-w-0">
              <span className="font-semibold text-[#C54A4A]">
                {metrics.openSafety.length} Safety Escalation{metrics.openSafety.length > 1 ? 's' : ''} Active (Stop-Work)
              </span>
              <span className="text-muted-foreground ml-2 hidden sm:inline">
                Normal completion is blocked until specialist demonstration review is recorded.
              </span>
            </div>
          </div>
          <span className="text-xs font-semibold text-[#C54A4A] shrink-0">Review →</span>
        </div>
      )}

      {/* Service Operations KPIs */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
          Field Service Operations
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          <KpiCard
            label="Pending Service Tickets"
            value={metrics.pendingTickets.length}
            subtext={`${metrics.unassigned.length} unassigned`}
            icon={Ticket}
            onClick={() => navigate('/tickets')}
          />
          <KpiCard
            label="Today's Appointments"
            value={metrics.todayAppts.length}
            subtext="Scheduled slots"
            icon={Clock}
            accentColor="text-[#5576B8]"
            onClick={() => navigate('/calendar')}
          />
          <KpiCard
            label="Awaiting Approval"
            value={metrics.awaitingApproval.length}
            subtext="Repair estimates"
            icon={AlertTriangle}
            accentColor="text-[#B97C24]"
            onClick={() => navigate('/approvals')}
          />
          <KpiCard
            label="Awaiting Spare Parts"
            value={metrics.awaitingParts.length}
            subtext={`${metrics.lowStock.length} low-stock SKUs`}
            icon={Package}
            accentColor="text-[#C1743B]"
            onClick={() => navigate('/command-centre')}
          />
          <KpiCard
            label="Completed Jobs"
            value={metrics.completedJobs.length}
            subtext="Recorded completions"
            icon={CheckCircle2}
            accentColor="text-[#20814F]"
            onClick={() => navigate('/completions')}
          />
          <KpiCard
            label="Active Technicians"
            value={scoped.technicians.filter((t) => t.availabilityStatus === 'Available').length}
            subtext={`of ${scoped.technicians.length} total`}
            icon={Wrench}
            accentColor="text-[#8069B6]"
            onClick={() => navigate('/technicians')}
          />
        </div>
      </div>

      {/* AMC KPIs */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
          Annual Maintenance Contracts (AMC)
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          <KpiCard
            label="Active AMC Contracts"
            value={metrics.activeAmc.length}
            subtext="Illustrative portfolio"
            icon={FileSignature}
            accentColor="text-[#218B72]"
            onClick={() => navigate('/amc/contracts')}
          />
          <KpiCard
            label="Covered AC Units"
            value={metrics.coveredUnits}
            subtext={`of ${scoped.equipment.length} registered`}
            icon={AirVent}
            accentColor="text-primary"
            onClick={() => navigate('/amc/covered-equipment')}
          />
          <KpiCard
            label="Upcoming Visits"
            value={metrics.upcomingVisits.length}
            subtext="Obligations pending"
            icon={CalendarClock}
            accentColor="text-[#5576B8]"
            onClick={() => navigate('/amc/upcoming-visits')}
          />
          <KpiCard
            label="Overdue Visits"
            value={metrics.overdueVisits.length}
            subtext="Action required"
            icon={AlertTriangle}
            accentColor="text-[#C54A4A]"
            onClick={() => navigate('/amc/schedules')}
          />
          <KpiCard
            label="Expiring Soon"
            value={metrics.expiringAmc.length}
            subtext="Within 45 demo days"
            icon={Clock}
            accentColor="text-[#B78327]"
            onClick={() => navigate('/amc/renewals')}
          />
          <KpiCard
            label="Completed AMC Visits"
            value={metrics.completedVisits.length}
            subtext="Entitlements consumed"
            icon={CheckCircle2}
            accentColor="text-[#20814F]"
            onClick={() => navigate('/amc/completed-visits')}
          />
        </div>
      </div>

      {/* Financial Snapshot */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
          Financial Overview (Demonstration Only)
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          <KpiCard label="Service Revenue" value={formatCurrencyCompact(metrics.fin.serviceRevenue)} subtext="Net billed service" icon={Wallet} onClick={() => navigate('/service-invoices')} />
          <KpiCard label="AMC Billings" value={formatCurrencyCompact(metrics.fin.amcBilled)} subtext={`Recognised: ${formatCurrencyCompact(metrics.fin.recognisedAmcRevenue)}`} icon={FileSignature} accentColor="text-[#218B72]" onClick={() => navigate('/amc-invoices')} />
          <KpiCard label="Collections" value={formatCurrencyCompact(metrics.fin.totalCollected)} subtext="Recorded payments" icon={CheckCircle2} accentColor="text-[#20814F]" onClick={() => navigate('/payments')} />
          <KpiCard label="Receivables" value={formatCurrencyCompact(metrics.fin.totalReceivables)} subtext="Open balances" icon={Clock} accentColor="text-[#B97C24]" onClick={() => navigate('/receivables')} />
          <KpiCard label="Parts Cost" value={formatCurrencyCompact(metrics.fin.partsConsumptionCost)} subtext="Consumed stock" icon={Package} accentColor="text-[#C1743B]" onClick={() => navigate('/part-consumption')} />
          <KpiCard label="Gross Contribution" value={formatCurrencyCompact(metrics.fin.grossContribution)} subtext="Earned demo margin" icon={TrendingUp} accentColor="text-primary" onClick={() => navigate('/profitability')} />
        </div>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-base">Service Request &amp; Completion Trend</h3>
            <span className="text-[11px] text-muted-foreground">Illustrative 5-month series</span>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="month" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Area type="monotone" dataKey="requests" stroke="#087F9C" fill="#087F9C" fillOpacity={0.18} name="Requests" />
                <Area type="monotone" dataKey="completed" stroke="#34A98B" fill="#34A98B" fillOpacity={0.18} name="Completed" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-base">Complaint Category Distribution</h3>
            <span className="text-[11px] text-muted-foreground">{scoped.tickets.length} tickets</span>
          </div>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={complaintDist} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={52} outerRadius={86} paddingAngle={2}>
                  {complaintDist.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
            {complaintDist.map((c, i) => (
              <span key={c.name} className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                {c.name} ({c.value})
              </span>
            ))}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-base">Registered Equipment by Brand</h3>
            <span className="text-[11px] text-muted-foreground">ID only — independent service</span>
          </div>
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={brandActivity} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis type="number" fontSize={11} />
                <YAxis type="category" dataKey="name" width={88} fontSize={11} />
                <Tooltip />
                <Bar dataKey="units" fill="#087F9C" radius={[0, 4, 4, 0]} name="AC Units" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-base">Branch Performance Comparison</h3>
            <span className="text-[11px] text-muted-foreground">Collections in ₹K</span>
          </div>
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchPerf}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
                <XAxis dataKey="branch" fontSize={12} />
                <YAxis fontSize={12} />
                <Tooltip />
                <Bar dataKey="tickets" fill="#5576B8" radius={[4, 4, 0, 0]} name="Tickets" />
                <Bar dataKey="contracts" fill="#34A98B" radius={[4, 4, 0, 0]} name="Active AMC" />
                <Bar dataKey="revenue" fill="#087F9C" radius={[4, 4, 0, 0]} name="Collected (₹K)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-display font-semibold text-sm">Priority Active Service Tickets</h3>
            <button onClick={() => navigate('/command-centre')} className="text-xs font-medium text-primary hover:underline">
              Open Command Centre →
            </button>
          </div>
          <div className="divide-y divide-border">
            {scoped.tickets
              .filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled')
              .slice(0, 6)
              .map((t) => (
                <div
                  key={t.id}
                  onClick={() => navigate(`/tickets/${t.id}`)}
                  className="px-4 py-2.5 flex items-center justify-between gap-3 cursor-pointer table-row-hover"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="tech-ref font-semibold text-primary">{t.ticketNo}</span>
                      <span className="text-xs text-muted-foreground truncate">{custMap.get(t.customerId) || 'Customer'}</span>
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {t.complaintCategory} • {t.assignedTechnicianId ? techMap.get(t.assignedTechnicianId) : 'Unassigned'}
                    </div>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              ))}
          </div>
        </Card>

        <Card className="p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-display font-semibold text-sm">Low-Stock Spare Parts &amp; Alerts</h3>
            <button onClick={() => navigate('/inventory')} className="text-xs font-medium text-primary hover:underline">
              View Inventory →
            </button>
          </div>
          <div className="divide-y divide-border">
            {metrics.lowStock.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted-foreground">
                All spare parts are above reorder thresholds.
              </div>
            ) : (
              metrics.lowStock.slice(0, 6).map(({ part, totalAvailable }) => (
                <div key={part.id} className="px-4 py-2.5 flex items-center justify-between gap-3 table-row-hover">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">{part.name}</div>
                    <div className="text-xs text-muted-foreground">
                      <span className="tech-ref">{part.partCode}</span> • Reorder: {part.reorderLevel} {part.unit}
                    </div>
                  </div>
                  <StatusBadge status={totalAvailable === 0 ? 'Out of Stock' : `Low (${totalAvailable})`} />
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
