import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Wallet, ReceiptText, CheckCircle2, PieChart } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { calculateProfitabilitySummary } from '@/domain/finance';
import { BRAND } from '@/config/brand';
import type { PaymentRecord, ServiceInvoice } from '@/types/models';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Field, Input, KpiCard, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, generateId } from '@/utils/format';
import { toast } from 'sonner';

export function FinancePage({ kind = 'ALL' }: { kind?: 'ALL' | 'Service' | 'AMC' | 'Receivables' | 'Profitability' }) {
  const { activeBranchId } = useAppStore();
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const contracts = useLiveQuery(() => db.amcContracts.toArray(), []) || [];
  const obligations = useLiveQuery(() => db.amcObligations.toArray(), []) || [];
  const movements = useLiveQuery(() => db.stockMovements.toArray(), []) || [];
  const techExpenses = useLiveQuery(() => db.technicianExpenses.toArray(), []) || [];
  const opExpenses = useLiveQuery(() => db.operatingExpenses.toArray(), []) || [];

  const [payInv, setPayInv] = useState<ServiceInvoice | null>(null);
  const [payAmount, setPayAmount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentRecord['method']>('UPI');

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);

  const scopedInvoices = useMemo(() => {
    return invoices.filter((i) => {
      if (activeBranchId !== 'ALL' && i.branchId !== activeBranchId) return false;
      if (kind === 'Service') return i.invoiceKind === 'Service';
      if (kind === 'AMC') return i.invoiceKind === 'AMC';
      if (kind === 'Receivables') return i.balanceAmount > 0 && i.status !== 'Cancelled';
      return true;
    });
  }, [invoices, activeBranchId, kind]);

  const prof = useMemo(
    () =>
      calculateProfitabilitySummary({
        invoices: activeBranchId === 'ALL' ? invoices : invoices.filter((i) => i.branchId === activeBranchId),
        contracts: activeBranchId === 'ALL' ? contracts : contracts.filter((c) => c.branchId === activeBranchId),
        obligations: activeBranchId === 'ALL' ? obligations : obligations.filter((o) => o.branchId === activeBranchId),
        stockMovements: movements,
        techExpenses: activeBranchId === 'ALL' ? techExpenses : techExpenses.filter((e) => e.branchId === activeBranchId),
        operatingExpenses: activeBranchId === 'ALL' ? opExpenses : opExpenses.filter((e) => e.branchId === activeBranchId),
      }),
    [activeBranchId, invoices, contracts, obligations, movements, techExpenses, opExpenses]
  );

  const handleRecordPayment = async () => {
    if (!payInv || payAmount <= 0 || payAmount > payInv.balanceAmount) {
      toast.error(`Enter a valid amount between ₹1 and ${formatCurrency(payInv?.balanceAmount || 0)}`);
      return;
    }
    const newPaid = Number((payInv.paidAmount + payAmount).toFixed(2));
    const newBal = Number((payInv.totalAmount - newPaid).toFixed(2));
    const newStatus: ServiceInvoice['status'] = newBal <= 0 ? 'Paid' : 'Partially Paid';

    await db.transaction('rw', [db.invoices, db.payments], async () => {
      await db.invoices.update(payInv.id, {
        paidAmount: newPaid,
        balanceAmount: newBal,
        status: newStatus,
      });
      await db.payments.add({
        id: generateId(),
        receiptNo: `LEO-RCP-${Date.now().toString().slice(-4)}`,
        invoiceId: payInv.id,
        customerId: payInv.customerId,
        branchId: payInv.branchId,
        invoiceKind: payInv.invoiceKind,
        paymentDate: new Date().toISOString().slice(0, 10),
        amount: payAmount,
        method: payMethod,
        referenceNo: `DEMO-${payMethod}-${Date.now().toString().slice(-4)}`,
        receivedBy: 'Accountant — Demo',
      });
    });

    toast.success(`Recorded ${formatCurrency(payAmount)} via ${payMethod} against ${payInv.invoiceNo}`);
    setPayInv(null);
  };

  const columns: ColumnDef<ServiceInvoice>[] = [
    { accessorKey: 'invoiceNo', header: 'Invoice No', cell: ({ row }) => <span className="tech-ref font-semibold text-primary">{row.original.invoiceNo}</span> },
    { accessorKey: 'invoiceKind', header: 'Type' },
    { id: 'customer', header: 'Customer', accessorFn: (r) => custMap.get(r.customerId) || '', cell: ({ row }) => <span className="text-xs font-medium">{custMap.get(row.original.customerId)}</span> },
    { accessorKey: 'issueDate', header: 'Issued', cell: ({ row }) => <span className="text-xs">{formatDate(row.original.issueDate)}</span> },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatCurrency(row.original.totalAmount)}</span> },
    { accessorKey: 'paidAmount', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-[#20814F]">{formatCurrency(row.original.paidAmount)}</span> },
    { accessorKey: 'balanceAmount', header: 'Balance', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatCurrency(row.original.balanceAmount)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.balanceAmount > 0 && row.original.status !== 'Cancelled' ? (
          <Button
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              setPayInv(row.original);
              setPayAmount(row.original.balanceAmount);
            }}
          >
            <Wallet className="h-3 w-3" /> Record Pay
          </Button>
        ) : (
          <span className="text-[11px] text-muted-foreground">Settled</span>
        ),
    },
  ];

  const title =
    kind === 'Profitability'
      ? 'Service & AMC Profitability Engine'
      : kind === 'AMC'
      ? 'AMC Invoices'
      : kind === 'Service'
      ? 'Service Invoices'
      : kind === 'Receivables'
      ? 'Customer Receivables'
      : 'Invoices & Billing';

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle={`${BRAND.invoiceDisclaimer} — Separates contracted value, billed amounts, cash collections and earned revenue.`}
        badge="Demo Finance"
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Service Revenue (Net)" value={formatCurrency(prof.serviceRevenue)} icon={ReceiptText} />
        <KpiCard label="AMC Recognised Revenue" value={formatCurrency(prof.recognisedAmcRevenue)} subtext={`Deferred: ${formatCurrency(prof.deferredAmcObligation)}`} icon={PieChart} accentColor="text-[#218B72]" />
        <KpiCard label="Total Collections" value={formatCurrency(prof.totalCollected)} icon={CheckCircle2} accentColor="text-[#20814F]" />
        <KpiCard label="Open Receivables" value={formatCurrency(prof.totalReceivables)} icon={Wallet} accentColor="text-[#B97C24]" />
      </div>

      {kind === 'Profitability' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <div className="text-xs text-muted-foreground">Parts Consumption Cost</div>
            <div className="kpi-value text-2xl font-bold mt-1 text-[#C1743B]">{formatCurrency(prof.partsConsumptionCost)}</div>
            <div className="text-[11px] text-muted-foreground mt-1">Only consumed job parts (transfers excluded)</div>
          </Card>
          <Card>
            <div className="text-xs text-muted-foreground">Technician &amp; Operating Expenses</div>
            <div className="kpi-value text-2xl font-bold mt-1">{formatCurrency(prof.techExpenseCost + prof.opExpenseCost)}</div>
            <div className="text-[11px] text-muted-foreground mt-1">Tech: {formatCurrency(prof.techExpenseCost)} • OpEx: {formatCurrency(prof.opExpenseCost)}</div>
          </Card>
          <Card>
            <div className="text-xs text-muted-foreground">Gross Service Contribution (Demo)</div>
            <div className="kpi-value text-2xl font-bold mt-1 text-primary">{formatCurrency(prof.grossContribution)}</div>
            <div className="text-[11px] text-muted-foreground mt-1">Net estimate after OpEx: {formatCurrency(prof.netDemoEstimate)}</div>
          </Card>
        </div>
      )}

      <DataTable
        data={scopedInvoices}
        columns={columns}
        searchPlaceholder="Search invoice no, customer..."
        exportFilename="leo-invoices"
        exportTitle={title}
        exportColumns={[
          { header: 'Invoice No', key: 'invoiceNo' },
          { header: 'Type', key: 'invoiceKind' },
          { header: 'Customer', key: (r) => custMap.get(r.customerId) || '' },
          { header: 'Issue Date', key: 'issueDate' },
          { header: 'Total', key: 'totalAmount' },
          { header: 'Paid', key: 'paidAmount' },
          { header: 'Balance', key: 'balanceAmount' },
          { header: 'Status', key: 'status' },
        ]}
      />

      <Modal open={!!payInv} onClose={() => setPayInv(null)} title={`Record Local Payment — ${payInv?.invoiceNo}`} size="sm">
        <div className="space-y-4">
          <div className="text-xs text-muted-foreground">
            Open Balance: <strong className="text-foreground">{formatCurrency(payInv?.balanceAmount || 0)}</strong> (Demo only — no real payment processing)
          </div>
          <Field label="Amount (₹)">
            <Input type="number" value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} />
          </Field>
          <Field label="Payment Method">
            <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentRecord['method'])}>
              <option>UPI</option>
              <option>Cash</option>
              <option>Bank Transfer</option>
              <option>Debit Card</option>
              <option>Credit Card</option>
              <option>Cheque</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPayInv(null)}>Cancel</Button>
            <Button onClick={handleRecordPayment}>Confirm Payment Receipt</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
