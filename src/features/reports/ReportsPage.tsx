import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { Button, Card, PageHeader } from '@/components/ui/primitives';
import { exportToCsv, exportToExcel, exportToPdf } from '@/utils/export';
import { toast } from 'sonner';

export function ReportsPage({ category = 'Service' }: { category?: string }) {
  const { activeBranchId } = useAppStore();
  const tickets = useLiveQuery(() => db.serviceTickets.toArray(), []) || [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];
  const contracts = useLiveQuery(() => db.amcContracts.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const technicians = useLiveQuery(() => db.technicians.toArray(), []) || [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];

  const rows = useMemo(() => {
    const byB = <T extends { branchId?: string }>(a: T[]) =>
      activeBranchId === 'ALL' ? a : a.filter((x) => x.branchId === activeBranchId);

    if (category === 'Technicians') {
      return byB(technicians).map((t) => ({
        name: t.name,
        code: t.techCode,
        assigned: tickets.filter((tk) => tk.assignedTechnicianId === t.id).length,
        completed: tickets.filter((tk) => tk.assignedTechnicianId === t.id && tk.status === 'Completed').length,
      }));
    }
    if (category === 'Branches') {
      return branches.map((b) => ({
        name: b.city,
        code: b.code,
        assigned: tickets.filter((tk) => tk.branchId === b.id).length,
        completed: contracts.filter((c) => c.branchId === b.id && c.status === 'Active').length,
      }));
    }
    return [
      { name: 'Total Tickets', code: 'SVC', assigned: byB(tickets).length, completed: byB(tickets).filter((t) => t.status === 'Completed').length },
      { name: 'AC Equipment', code: 'EQ', assigned: byB(equipment).length, completed: byB(equipment).filter((e) => e.amcStatus === 'Active').length },
      { name: 'AMC Contracts', code: 'AMC', assigned: byB(contracts).length, completed: byB(contracts).filter((c) => c.status === 'Active').length },
      { name: 'Invoices', code: 'FIN', assigned: byB(invoices).length, completed: byB(invoices).filter((i) => i.status === 'Paid').length },
    ];
  }, [activeBranchId, category, tickets, equipment, contracts, branches, technicians, invoices]);

  const exportCols = [
    { header: 'Metric / Entity', key: 'name' as const },
    { header: 'Code', key: 'code' as const },
    { header: 'Total / Assigned', key: 'assigned' as const },
    { header: 'Completed / Active', key: 'completed' as const },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${category} Reports & Analytics`}
        subtitle="Filtered live IndexedDB dataset ready for PDF, Excel, CSV and print export."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => { exportToCsv(`leo-${category.toLowerCase()}-report`, exportCols, rows); toast.success('CSV exported'); }}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={async () => { await exportToExcel(`leo-${category.toLowerCase()}-report`, category, exportCols, rows); toast.success('Excel exported'); }}>
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </Button>
            <Button size="sm" onClick={async () => { await exportToPdf(`leo-${category.toLowerCase()}-report`, `${category} Analytics Report`, exportCols, rows); toast.success('PDF exported'); }}>
              <FileText className="h-3.5 w-3.5" /> PDF
            </Button>
          </>
        }
      />

      <Card>
        <div className="h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows}>
              <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} />
              <XAxis dataKey="name" fontSize={11} />
              <YAxis fontSize={11} />
              <Tooltip />
              <Bar dataKey="assigned" fill="#087F9C" radius={[4, 4, 0, 0]} name="Total / Assigned" />
              <Bar dataKey="completed" fill="#34A98B" radius={[4, 4, 0, 0]} name="Completed / Active" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-0 overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface-secondary/60 border-b border-border text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-2.5">Metric / Entity</th>
              <th className="px-4 py-2.5">Code</th>
              <th className="px-4 py-2.5 text-right">Total / Assigned</th>
              <th className="px-4 py-2.5 text-right">Completed / Active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.name} className="table-row-hover">
                <td className="px-4 py-2.5 font-medium">{r.name}</td>
                <td className="px-4 py-2.5 tech-ref text-muted-foreground">{r.code}</td>
                <td className="px-4 py-2.5 text-right tabular-nums font-semibold">{r.assigned}</td>
                <td className="px-4 py-2.5 text-right tabular-nums text-[#20814F] font-semibold">{r.completed}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
