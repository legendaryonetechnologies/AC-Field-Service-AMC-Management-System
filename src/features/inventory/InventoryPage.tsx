import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowLeftRight, MinusCircle, Warehouse, Truck } from 'lucide-react';
import { db } from '@/database/db';
import { getAvailableQty, validateStockWithdrawal } from '@/domain/inventory';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, generateId } from '@/utils/format';
import { toast } from 'sonner';

interface InventoryRow {
  balanceId: string;
  partId: string;
  partCode: string;
  partName: string;
  category: string;
  locationId: string;
  locationName: string;
  physicalQty: number;
  allocatedQty: number;
  availableQty: number;
  reorderLevel: number;
  unitCost: number;
  value: number;
  status: string;
}

export function InventoryPage({ mode = 'central' }: { mode?: 'central' | 'van' }) {
  const parts = useLiveQuery(() => db.spareParts.toArray(), []) || [];
  const locations = useLiveQuery(() => db.stockLocations.toArray(), []) || [];
  const balances = useLiveQuery(() => db.stockBalances.toArray(), []) || [];

  const [transferOpen, setTransferOpen] = useState(false);
  const [consumeOpen, setConsumeOpen] = useState(false);
  const [selectedBalance, setSelectedBalance] = useState<InventoryRow | null>(null);
  const [qty, setQty] = useState(1);
  const [targetLocId, setTargetLocId] = useState('van-1');

  const partMap = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);
  const locMap = useMemo(() => new Map(locations.map((l) => [l.id, l])), [locations]);

  const rows = useMemo<InventoryRow[]>(() => {
    return balances
      .filter((b) => {
        const loc = locMap.get(b.locationId);
        if (!loc) return false;
        return mode === 'van' ? loc.type === 'Technician Van' : loc.type !== 'Technician Van';
      })
      .map((b) => {
        const part = partMap.get(b.partId);
        const loc = locMap.get(b.locationId);
        const avail = getAvailableQty(b);
        return {
          balanceId: b.id,
          partId: b.partId,
          partCode: part?.partCode || '',
          partName: part?.name || 'Spare Part',
          category: part?.category || '',
          locationId: b.locationId,
          locationName: loc?.name || b.locationId,
          physicalQty: b.physicalQty,
          allocatedQty: b.allocatedQty,
          availableQty: avail,
          reorderLevel: part?.reorderLevel || 0,
          unitCost: part?.acquisitionCost || 0,
          value: b.physicalQty * (part?.acquisitionCost || 0),
          status: avail === 0 ? 'Out of Stock' : avail <= (part?.reorderLevel || 0) ? 'Low Stock' : 'In Stock',
        };
      });
  }, [balances, partMap, locMap, mode]);

  const totalValue = rows.reduce((s, r) => s + r.value, 0);

  const columns: ColumnDef<InventoryRow>[] = [
    { accessorKey: 'partCode', header: 'Part Code', cell: ({ row }) => <span className="tech-ref font-semibold text-primary">{row.original.partCode}</span> },
    { accessorKey: 'partName', header: 'Spare Part', cell: ({ row }) => <span className="font-medium text-xs">{row.original.partName}</span> },
    { accessorKey: 'locationName', header: mode === 'van' ? 'Technician Van' : 'Warehouse' },
    { accessorKey: 'physicalQty', header: 'Physical', cell: ({ row }) => <span className="tabular-nums">{row.original.physicalQty}</span> },
    { accessorKey: 'availableQty', header: 'Available', cell: ({ row }) => <span className="tabular-nums font-bold">{row.original.availableQty}</span> },
    { accessorKey: 'value', header: 'Value', cell: ({ row }) => <span className="tabular-nums">{formatCurrency(row.original.value)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      cell: ({ row }) => (
        <div className="flex gap-1.5">
          {mode === 'central' && (
            <Button
              size="sm"
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedBalance(row.original);
                setQty(1);
                setTransferOpen(true);
              }}
            >
              <ArrowLeftRight className="h-3 w-3" /> Issue to Van
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedBalance(row.original);
              setQty(1);
              setConsumeOpen(true);
            }}
          >
            <MinusCircle className="h-3 w-3" /> Consume
          </Button>
        </div>
      ),
    },
  ];

  const handleTransfer = async () => {
    if (!selectedBalance) return;
    const bal = await db.stockBalances.get(selectedBalance.balanceId);
    const check = validateStockWithdrawal(bal, qty);
    if (!check.valid || !bal) {
      toast.error(check.reason || 'Transfer blocked');
      return;
    }
    const destId = `${targetLocId}:${selectedBalance.partId}`;
    await db.transaction('rw', [db.stockBalances, db.stockMovements], async () => {
      await db.stockBalances.update(bal.id, { physicalQty: bal.physicalQty - qty });
      const dest = await db.stockBalances.get(destId);
      if (dest) {
        await db.stockBalances.update(destId, { physicalQty: dest.physicalQty + qty });
      } else {
        await db.stockBalances.add({
          id: destId,
          locationId: targetLocId,
          partId: selectedBalance.partId,
          physicalQty: qty,
          allocatedQty: 0,
          damagedQty: 0,
        });
      }
      await db.stockMovements.add({
        id: generateId(),
        refNo: `TRF-${Date.now().toString().slice(-4)}`,
        partId: selectedBalance.partId,
        movementType: 'Transfer Out',
        fromLocationId: selectedBalance.locationId,
        toLocationId: targetLocId,
        qty,
        unitCost: selectedBalance.unitCost,
        date: new Date().toISOString().slice(0, 10),
        notes: 'Issued to technician van stock (not counted as expense until consumed).',
      });
    });
    toast.success(`Transferred ${qty} × ${selectedBalance.partCode} to technician van stock.`);
    setTransferOpen(false);
  };

  const handleConsume = async () => {
    if (!selectedBalance) return;
    const bal = await db.stockBalances.get(selectedBalance.balanceId);
    const check = validateStockWithdrawal(bal, qty);
    if (!check.valid || !bal) {
      toast.error(check.reason || 'Consumption blocked');
      return;
    }
    await db.transaction('rw', [db.stockBalances, db.stockMovements], async () => {
      await db.stockBalances.update(bal.id, { physicalQty: bal.physicalQty - qty });
      await db.stockMovements.add({
        id: generateId(),
        refNo: `CON-${Date.now().toString().slice(-4)}`,
        partId: selectedBalance.partId,
        movementType: 'Consumption',
        fromLocationId: selectedBalance.locationId,
        qty,
        unitCost: selectedBalance.unitCost,
        date: new Date().toISOString().slice(0, 10),
        notes: 'Recorded service part consumption.',
      });
    });
    toast.success(`Recorded consumption of ${qty} × ${selectedBalance.partCode}.`);
    setConsumeOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'van' ? 'Technician Van Stock' : 'Central Spare Parts Inventory'}
        subtitle={
          mode === 'van'
            ? 'Mobile toolkit balances held by technicians. Transfers do not count as expenses until consumed on a job.'
            : 'Warehouse stock balances with transactional transfers and negative-stock prevention.'
        }
        badge={`Total Valuation: ${formatCurrency(totalValue)}`}
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Card className="flex items-center gap-3">
          {mode === 'van' ? <Truck className="h-8 w-8 text-primary" /> : <Warehouse className="h-8 w-8 text-primary" />}
          <div>
            <div className="text-xs text-muted-foreground">Stock Lines</div>
            <div className="kpi-value text-2xl font-bold">{rows.length}</div>
          </div>
        </Card>
        <Card>
          <div className="text-xs text-muted-foreground">Low / Out of Stock Lines</div>
          <div className="kpi-value text-2xl font-bold text-[#C54A4A]">{rows.filter((r) => r.status !== 'In Stock').length}</div>
        </Card>
        <Card>
          <div className="text-xs text-muted-foreground">Acquisition Cost Valuation</div>
          <div className="kpi-value text-2xl font-bold">{formatCurrency(totalValue)}</div>
        </Card>
      </div>

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search part code, name, location..."
        exportFilename={mode === 'van' ? 'leo-van-stock' : 'leo-central-inventory'}
        exportTitle={mode === 'van' ? 'Technician Van Stock' : 'Central Spare Parts Inventory'}
        exportColumns={[
          { header: 'Part Code', key: 'partCode' },
          { header: 'Part Name', key: 'partName' },
          { header: 'Location', key: 'locationName' },
          { header: 'Physical', key: 'physicalQty' },
          { header: 'Available', key: 'availableQty' },
          { header: 'Unit Cost', key: 'unitCost' },
          { header: 'Total Value', key: 'value' },
        ]}
      />

      <Modal open={transferOpen} onClose={() => setTransferOpen(false)} title="Transfer Stock to Technician Van" size="sm">
        <div className="space-y-4">
          <div className="text-xs text-muted-foreground">
            Part: <strong>{selectedBalance?.partName}</strong> (Available: {selectedBalance?.availableQty})
          </div>
          <Field label="Target Technician Van">
            <Select value={targetLocId} onChange={(e) => setTargetLocId(e.target.value)}>
              {locations.filter((l) => l.type === 'Technician Van').map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Quantity to Issue">
            <Input type="number" min={1} max={selectedBalance?.availableQty || 1} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTransferOpen(false)}>Cancel</Button>
            <Button onClick={handleTransfer}>Transfer Stock</Button>
          </div>
        </div>
      </Modal>

      <Modal open={consumeOpen} onClose={() => setConsumeOpen(false)} title="Record Part Consumption" size="sm">
        <div className="space-y-4">
          <div className="text-xs text-muted-foreground">
            Part: <strong>{selectedBalance?.partName}</strong> (Available: {selectedBalance?.availableQty})
          </div>
          <Field label="Quantity Consumed">
            <Input type="number" min={1} max={selectedBalance?.availableQty || 1} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConsumeOpen(false)}>Cancel</Button>
            <Button onClick={handleConsume}>Confirm Consumption</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
