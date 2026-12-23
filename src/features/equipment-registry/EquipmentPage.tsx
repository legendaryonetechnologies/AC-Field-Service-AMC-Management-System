import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import JsBarcode from 'jsbarcode';
import { ArrowLeft, Plus, AirVent, ShieldCheck, History, FileSignature } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import type { EquipmentAsset, EquipmentCategory } from '@/types/models';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDate, generateId } from '@/utils/format';
import { toast } from 'sonner';

export function EquipmentPage() {
  const { activeBranchId } = useAppStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const locations = useLiveQuery(() => db.customerLocations.toArray(), []) || [];
  const brands = useLiveQuery(() => db.equipmentBrands.toArray(), []) || [];
  const models = useLiveQuery(() => db.equipmentModels.toArray(), []) || [];

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const locMap = useMemo(() => new Map(locations.map((l) => [l.id, l.siteName])), [locations]);

  const [form, setForm] = useState({
    customerId: '',
    locationId: '',
    category: 'Inverter Split AC' as EquipmentCategory,
    brandId: 'brd-1',
    modelId: 'mod-1',
    serialRef: '',
    coolingCapacity: '1.5 Ton',
    roomArea: 'Living Room',
    installationDate: new Date().toISOString().slice(0, 10),
  });

  const filtered = useMemo(
    () => equipment.filter((e) => activeBranchId === 'ALL' || e.branchId === activeBranchId),
    [equipment, activeBranchId]
  );

  const columns: ColumnDef<EquipmentAsset>[] = [
    {
      accessorKey: 'equipmentId',
      header: 'Equipment ID',
      cell: ({ row }) => <span className="tech-ref font-semibold text-primary">{row.original.equipmentId}</span>,
    },
    {
      id: 'brandModel',
      header: 'Brand / Model',
      accessorFn: (r) => `${r.brandName} ${r.modelRef}`,
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.brandName} {row.original.coolingCapacity}</div>
          <div className="text-[11px] text-muted-foreground">{row.original.category} • {row.original.modelRef}</div>
        </div>
      ),
    },
    {
      id: 'customer',
      header: 'Customer / Site',
      accessorFn: (r) => custMap.get(r.customerId) || '',
      cell: ({ row }) => (
        <div>
          <div className="text-xs font-medium">{custMap.get(row.original.customerId)}</div>
          <div className="text-[11px] text-muted-foreground">{locMap.get(row.original.locationId)}</div>
        </div>
      ),
    },
    {
      accessorKey: 'serialRef',
      header: 'Demo Serial',
      cell: ({ row }) => <span className="tech-ref text-xs">{row.original.serialRef}</span>,
    },
    {
      accessorKey: 'amcStatus',
      header: 'AMC',
      cell: ({ row }) => <StatusBadge status={row.original.amcStatus} />,
    },
    {
      accessorKey: 'warrantyStatus',
      header: 'Warranty',
      cell: ({ row }) => <StatusBadge status={row.original.warrantyStatus} />,
    },
  ];

  const handleRegister = async () => {
    const cust = customers.find((c) => c.id === form.customerId);
    if (!cust) {
      toast.error('Select a customer.');
      return;
    }
    const loc = locations.find((l) => l.id === form.locationId && l.customerId === cust.id) || locations.find((l) => l.customerId === cust.id);
    if (!loc) {
      toast.error('Customer has no service location.');
      return;
    }
    const serial = form.serialRef.trim() || `DEMO-SN-${Date.now().toString().slice(-5)}`;
    if (equipment.some((e) => e.serialRef.toLowerCase() === serial.toLowerCase())) {
      toast.error('Duplicate equipment serial reference detected.');
      return;
    }
    const brd = brands.find((b) => b.id === form.brandId) || brands[0];
    const mod = models.find((m) => m.id === form.modelId) || models[0];
    const eqCode = `LEO-AC-${String(equipment.length + 1).padStart(4, '0')}`;

    await db.equipment.add({
      id: generateId(),
      equipmentId: eqCode,
      customerId: cust.id,
      locationId: loc.id,
      branchId: cust.branchId,
      category: form.category,
      brandId: brd.id,
      modelId: mod.id,
      brandName: brd.name,
      modelRef: mod.modelRef,
      serialRef: serial,
      coolingCapacity: form.coolingCapacity,
      installationDate: form.installationDate,
      roomArea: form.roomArea,
      warrantyStatus: 'Active',
      amcStatus: 'Not Covered',
      status: 'Active',
    });
    toast.success(`Equipment ${eqCode} registered.`);
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="AC Equipment Registry"
        subtitle="Track installed AC assets, serial references, locations, warranties and AMC coverage across all sites."
        badge={`${filtered.length} units`}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Register AC Unit
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search LEO-AC-0042, serial, brand..."
        exportFilename="leo-ac-equipment"
        exportTitle="AC Equipment Registry"
        exportColumns={[
          { header: 'Equipment ID', key: 'equipmentId' },
          { header: 'Brand', key: 'brandName' },
          { header: 'Model', key: 'modelRef' },
          { header: 'Category', key: 'category' },
          { header: 'Capacity', key: 'coolingCapacity' },
          { header: 'Serial Ref', key: 'serialRef' },
          { header: 'AMC Status', key: 'amcStatus' },
          { header: 'Warranty', key: 'warrantyStatus' },
        ]}
        onRowClick={(e) => navigate(`/equipment/${e.id}`)}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Register AC Equipment">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Customer" required className="sm:col-span-2">
            <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value, locationId: '' })}>
              <option value="">Select customer...</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.code})</option>)}
            </Select>
          </Field>
          <Field label="Service Location">
            <Select value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })}>
              <option value="">Default location</option>
              {locations.filter((l) => l.customerId === form.customerId).map((l) => (
                <option key={l.id} value={l.id}>{l.siteName}</option>
              ))}
            </Select>
          </Field>
          <Field label="Category">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as EquipmentCategory })}>
              <option>Split AC</option>
              <option>Inverter Split AC</option>
              <option>Window AC</option>
              <option>Cassette AC</option>
              <option>Floor-Standing AC</option>
              <option>Ducted AC</option>
              <option>Commercial HVAC Unit</option>
            </Select>
          </Field>
          <Field label="Brand">
            <Select value={form.brandId} onChange={(e) => setForm({ ...form, brandId: e.target.value })}>
              {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </Field>
          <Field label="Cooling Capacity Descriptor">
            <Select value={form.coolingCapacity} onChange={(e) => setForm({ ...form, coolingCapacity: e.target.value })}>
              <option>1.0 Ton</option>
              <option>1.5 Ton</option>
              <option>2.0 Ton</option>
              <option>3.0 Ton</option>
              <option>4.0 Ton</option>
            </Select>
          </Field>
          <Field label="Demo Serial Reference">
            <Input value={form.serialRef} onChange={(e) => setForm({ ...form, serialRef: e.target.value })} placeholder="DEMO-SN-XXXX" />
          </Field>
          <Field label="Room / Operational Area">
            <Input value={form.roomArea} onChange={(e) => setForm({ ...form, roomArea: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleRegister}>Register Unit</Button>
        </div>
      </Modal>
    </div>
  );
}

export function EquipmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const barcodeRef = useRef<SVGSVGElement | null>(null);

  const eq = useLiveQuery(() => (id ? db.equipment.get(id) : undefined), [id]);
  const customer = useLiveQuery(() => (eq ? db.customers.get(eq.customerId) : undefined), [eq]);
  const location = useLiveQuery(() => (eq ? db.customerLocations.get(eq.locationId) : undefined), [eq]);
  const tickets = useLiveQuery(() => (eq ? db.serviceTickets.where('equipmentId').equals(eq.id).toArray() : []), [eq]) || [];
  const obligations = useLiveQuery(() => (eq ? db.amcObligations.where('equipmentId').equals(eq.id).toArray() : []), [eq]) || [];
  const warranties = useLiveQuery(() => (eq ? db.warranties.where('equipmentId').equals(eq.id).toArray() : []), [eq]) || [];

  useEffect(() => {
    if (eq && barcodeRef.current) {
      try {
        JsBarcode(barcodeRef.current, eq.equipmentId, {
          format: 'CODE128',
          width: 1.6,
          height: 36,
          displayValue: true,
          fontSize: 11,
          margin: 4,
        });
      } catch {
        // ignore barcode render errors
      }
    }
  }, [eq]);

  if (!eq) {
    return (
      <Card className="p-8 text-center">
        <p className="text-muted-foreground">Equipment asset not found.</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate('/equipment')}>Back to Registry</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Button variant="ghost" size="sm" onClick={() => navigate('/equipment')}>
        <ArrowLeft className="h-4 w-4" /> Equipment Registry
      </Button>

      <div className="panel-card p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <AirVent className="h-5 w-5 text-primary" />
            <h1 className="font-display text-2xl font-bold">{eq.equipmentId}</h1>
            <StatusBadge status={`AMC: ${eq.amcStatus}`} />
            <StatusBadge status={`Warranty: ${eq.warrantyStatus}`} />
          </div>
          <p className="text-sm text-muted-foreground">
            {eq.brandName} {eq.modelRef} • {eq.category} • {eq.coolingCapacity} • Serial: <span className="tech-ref">{eq.serialRef}</span>
          </p>
          <p className="text-xs text-muted-foreground">
            Customer: <button onClick={() => customer && navigate(`/customers/${customer.id}`)} className="text-primary hover:underline">{customer?.name}</button> • Site: {location?.siteName} ({eq.roomArea})
          </p>
        </div>
        <div className="bg-white rounded-md border border-border p-2 shrink-0 self-start">
          <svg ref={barcodeRef} />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card><div className="text-xs text-muted-foreground">Installation Date</div><div className="font-semibold mt-1">{formatDate(eq.installationDate)}</div></Card>
        <Card><div className="text-xs text-muted-foreground">Total Service Visits</div><div className="kpi-value text-2xl font-bold mt-1">{tickets.length}</div></Card>
        <Card><div className="text-xs text-muted-foreground">AMC Obligations</div><div className="kpi-value text-2xl font-bold mt-1">{obligations.length}</div></Card>
        <Card><div className="text-xs text-muted-foreground">Next Planned Service</div><div className="font-semibold mt-1">{formatDate(eq.nextPlannedService)}</div></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <h3 className="font-display font-semibold text-sm flex items-center gap-2 mb-3"><History className="h-4 w-4 text-primary" /> Service Ticket History</h3>
          <div className="space-y-2">
            {tickets.length === 0 ? (
              <div className="text-xs text-muted-foreground py-4">No service tickets recorded for this unit yet.</div>
            ) : (
              tickets.map((t) => (
                <div key={t.id} onClick={() => navigate(`/tickets/${t.id}`)} className="rounded-md border border-border p-2.5 text-xs cursor-pointer hover:border-primary/50 flex items-center justify-between gap-2">
                  <div>
                    <span className="tech-ref font-semibold text-primary">{t.ticketNo}</span> — {t.complaintCategory}
                    <div className="text-muted-foreground">{formatDate(t.createdAt)} • {t.serviceCategoryName}</div>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <h3 className="font-display font-semibold text-sm flex items-center gap-2 mb-3"><FileSignature className="h-4 w-4 text-accent" /> AMC Maintenance Schedule</h3>
          <div className="space-y-2">
            {obligations.length === 0 ? (
              <div className="text-xs text-muted-foreground py-4">No AMC obligations linked to this equipment.</div>
            ) : (
              obligations.map((o) => (
                <div key={o.id} className="rounded-md border border-border p-2.5 text-xs flex items-center justify-between gap-2">
                  <div>
                    <span className="tech-ref font-semibold">{o.visitRef}</span> — {o.periodLabel}
                    <div className="text-muted-foreground">Planned: {formatDate(o.plannedDate)} • Entitlement Consumed: {o.entitlementConsumed ? 'Yes' : 'No'}</div>
                  </div>
                  <StatusBadge status={o.status} />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <h3 className="font-display font-semibold text-sm flex items-center gap-2 mb-3"><ShieldCheck className="h-4 w-4 text-primary" /> Warranty Records</h3>
          {warranties.length === 0 ? (
            <div className="text-xs text-muted-foreground">No active warranty records linked (illustrative records only).</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {warranties.map((w) => (
                <div key={w.id} className="rounded-md border border-border p-3 text-xs flex items-center justify-between gap-2">
                  <div>
                    <div className="font-semibold">{w.warrantyNo} — {w.type}</div>
                    <div className="text-muted-foreground">{w.provider} • Valid until {formatDate(w.expiryDate)}</div>
                  </div>
                  <StatusBadge status={w.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
