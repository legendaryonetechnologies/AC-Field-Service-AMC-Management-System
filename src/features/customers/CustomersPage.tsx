import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowLeft, Plus, Building2, MapPin, AirVent, Ticket, FileSignature } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import type { Customer, CustomerCategory } from '@/types/models';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, generateId } from '@/utils/format';
import { logActivity } from '@/domain/notifications';
import { toast } from 'sonner';

export function CustomersPage({ filterCorporate = false }: { filterCorporate?: boolean }) {
  const { activeBranchId, activeRoleId } = useAppStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const locations = useLiveQuery(() => db.customerLocations.toArray(), []) || [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const zones = useLiveQuery(() => db.serviceZones.toArray(), []) || [];

  const [form, setForm] = useState({
    name: '',
    companyName: '',
    category: 'Residential Customer' as CustomerCategory,
    phone: '',
    email: '',
    city: 'Erode',
    branchId: 'br-erode',
    billingAddress: '',
    siteName: 'Main Residence — Demo',
  });

  const filtered = useMemo(() => {
    return customers.filter((c) => {
      if (activeBranchId !== 'ALL' && c.branchId !== activeBranchId) return false;
      if (filterCorporate && !c.companyName && c.category === 'Residential Customer') return false;
      return true;
    });
  }, [customers, activeBranchId, filterCorporate]);

  const locCounts = useMemo(() => {
    const m = new Map<string, number>();
    locations.forEach((l) => m.set(l.customerId, (m.get(l.customerId) || 0) + 1));
    return m;
  }, [locations]);

  const eqCounts = useMemo(() => {
    const m = new Map<string, number>();
    equipment.forEach((e) => m.set(e.customerId, (m.get(e.customerId) || 0) + 1));
    return m;
  }, [equipment]);

  const columns: ColumnDef<Customer>[] = [
    {
      accessorKey: 'code',
      header: 'Code',
      cell: ({ row }) => <span className="tech-ref font-semibold text-primary">{row.original.code}</span>,
    },
    {
      accessorKey: 'name',
      header: 'Customer Name',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.name}</div>
          <div className="text-[11px] text-muted-foreground">{row.original.phone}</div>
        </div>
      ),
    },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    {
      id: 'sites',
      header: 'Locations',
      cell: ({ row }) => <span className="tabular-nums">{locCounts.get(row.original.id) || 0}</span>,
    },
    {
      id: 'units',
      header: 'AC Units',
      cell: ({ row }) => <span className="tabular-nums font-medium">{eqCounts.get(row.original.id) || 0}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} />,
    },
  ];

  const handleCreate = async () => {
    if (!form.name.trim()) {
      toast.error('Customer name is required.');
      return;
    }
    const custId = generateId();
    const code = `LEO-CUST-${String(customers.length + 1).padStart(4, '0')}`;
    const branch = branches.find((b) => b.id === form.branchId) || branches[0];
    const zone = zones.find((z) => z.branchId === branch?.id) || zones[0];

    await db.transaction('rw', [db.customers, db.customerLocations], async () => {
      await db.customers.add({
        id: custId,
        code,
        name: form.name.trim(),
        companyName: form.companyName.trim() || undefined,
        category: form.category,
        phone: form.phone || '+91 90000 00000 (Demo)',
        email: form.email || 'demo@example.invalid',
        billingAddress: form.billingAddress || `${form.city} — Demo Address`,
        city: branch?.city || form.city,
        branchId: branch?.id || 'br-erode',
        preferredContact: 'Phone',
        creditTermsDays: form.companyName ? 15 : 0,
        active: true,
        createdAt: new Date().toISOString().slice(0, 10),
      });
      await db.customerLocations.add({
        id: generateId(),
        code: `LOC-${String(locations.length + 1).padStart(4, '0')}`,
        customerId: custId,
        siteName: form.siteName || 'Primary Location — Demo',
        address: form.billingAddress || `${form.city} — Demo Address`,
        city: branch?.city || form.city,
        zoneId: zone?.id || 'zn-erd-1',
        branchId: branch?.id || 'br-erode',
        contactPerson: form.name.trim(),
        contactPhone: form.phone || '+91 90000 00000',
        propertyCategory: form.companyName ? 'Commercial' : 'Residential',
        preferredHours: '09:30 – 18:00',
        active: true,
      });
    });

    await logActivity({
      roleId: activeRoleId,
      branchId: branch?.id || 'br-erode',
      module: 'Customers',
      action: 'Created Customer',
      recordRef: code,
      details: `${form.name} (${form.category})`,
    });

    toast.success(`Customer ${code} created with primary service location.`);
    setOpen(false);
    setForm({ ...form, name: '', companyName: '', phone: '', email: '', billingAddress: '' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={filterCorporate ? 'Corporate Accounts' : 'Customer Directory'}
        subtitle="Residential and commercial AC service accounts with linked service locations and equipment."
        badge={`${filtered.length} accounts`}
        actions={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> Add Customer
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search customer name, code, city..."
        exportFilename="leo-customers"
        exportTitle="Customer Directory"
        exportColumns={[
          { header: 'Code', key: 'code' },
          { header: 'Name', key: 'name' },
          { header: 'Category', key: 'category' },
          { header: 'City', key: 'city' },
          { header: 'Phone', key: 'phone' },
          { header: 'Email', key: 'email' },
        ]}
        onRowClick={(c) => navigate(`/customers/${c.id}`)}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Register New Customer">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Customer Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Kavitha R. — Demo" />
          </Field>
          <Field label="Category">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CustomerCategory })}>
              <option>Residential Customer</option>
              <option>Apartment Customer</option>
              <option>Office Customer</option>
              <option>Retail Showroom</option>
              <option>Hotel</option>
              <option>Hospital Facility</option>
              <option>Corporate AMC Customer</option>
            </Select>
          </Field>
          <Field label="Company Name (Optional)">
            <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </Field>
          <Field label="Service Branch">
            <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </Field>
          <Field label="Demo Phone">
            <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 90000 12345" />
          </Field>
          <Field label="Demo Email">
            <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.invalid" />
          </Field>
          <Field label="Primary Site Name" className="sm:col-span-2">
            <Input value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })} />
          </Field>
          <Field label="Address Placeholder" className="sm:col-span-2">
            <Input value={form.billingAddress} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} />
          </Field>
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleCreate}>Save Customer</Button>
        </div>
      </Modal>
    </div>
  );
}

export function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const customer = useLiveQuery(() => (id ? db.customers.get(id) : undefined), [id]);
  const locations = useLiveQuery(() => (id ? db.customerLocations.where('customerId').equals(id).toArray() : []), [id]) || [];
  const equipment = useLiveQuery(() => (id ? db.equipment.where('customerId').equals(id).toArray() : []), [id]) || [];
  const tickets = useLiveQuery(() => (id ? db.serviceTickets.where('customerId').equals(id).toArray() : []), [id]) || [];
  const contracts = useLiveQuery(() => (id ? db.amcContracts.where('customerId').equals(id).toArray() : []), [id]) || [];
  const invoices = useLiveQuery(() => (id ? db.invoices.where('customerId').equals(id).toArray() : []), [id]) || [];

  if (!customer) {
    return (
      <Card className="p-8 text-center">
        <p className="text-muted-foreground">Customer record not found.</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate('/customers')}>
          Back to Directory
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/customers')}>
          <ArrowLeft className="h-4 w-4" /> Customers
        </Button>
      </div>

      <PageHeader
        title={customer.name}
        subtitle={`${customer.code} • ${customer.category} • ${customer.city}`}
        badge={customer.active ? 'Active Account' : 'Inactive'}
        actions={
          <Button size="sm" onClick={() => navigate('/service-requests')}>
            <Plus className="h-3.5 w-3.5" /> New Service Request
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <Card><div className="text-xs text-muted-foreground">Service Locations</div><div className="kpi-value text-2xl font-bold mt-1">{locations.length}</div></Card>
        <Card><div className="text-xs text-muted-foreground">Registered AC Units</div><div className="kpi-value text-2xl font-bold mt-1">{equipment.length}</div></Card>
        <Card><div className="text-xs text-muted-foreground">Service Tickets</div><div className="kpi-value text-2xl font-bold mt-1">{tickets.length}</div></Card>
        <Card><div className="text-xs text-muted-foreground">Open Balance</div><div className="kpi-value text-2xl font-bold mt-1">{formatCurrency(invoices.reduce((s, i) => s + i.balanceAmount, 0))}</div></Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <h3 className="font-display font-semibold text-sm flex items-center gap-2 mb-3"><MapPin className="h-4 w-4 text-primary" /> Service Locations</h3>
          <div className="space-y-2">
            {locations.map((l) => (
              <div key={l.id} className="rounded-md border border-border p-3 text-xs">
                <div className="font-semibold text-foreground">{l.siteName} <span className="tech-ref text-muted-foreground ml-1">{l.code}</span></div>
                <div className="text-muted-foreground mt-0.5">{l.address} • {l.city}</div>
                <div className="text-muted-foreground mt-0.5">Hours: {l.preferredHours}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="font-display font-semibold text-sm flex items-center gap-2 mb-3"><AirVent className="h-4 w-4 text-primary" /> Registered AC Equipment</h3>
          <div className="space-y-2">
            {equipment.map((e) => (
              <div key={e.id} onClick={() => navigate(`/equipment/${e.id}`)} className="rounded-md border border-border p-3 text-xs cursor-pointer hover:border-primary/50 flex items-center justify-between gap-2">
                <div>
                  <div className="font-semibold"><span className="tech-ref text-primary">{e.equipmentId}</span> — {e.brandName} {e.coolingCapacity}</div>
                  <div className="text-muted-foreground">{e.category} • {e.roomArea} • SN: {e.serialRef}</div>
                </div>
                <StatusBadge status={`AMC: ${e.amcStatus}`} />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="font-display font-semibold text-sm flex items-center gap-2 mb-3"><Ticket className="h-4 w-4 text-primary" /> Service History</h3>
          <div className="space-y-2">
            {tickets.slice(0, 8).map((t) => (
              <div key={t.id} onClick={() => navigate(`/tickets/${t.id}`)} className="rounded-md border border-border p-2.5 text-xs cursor-pointer hover:border-primary/50 flex items-center justify-between gap-2">
                <div>
                  <span className="tech-ref font-semibold text-primary">{t.ticketNo}</span> — {t.complaintCategory}
                  <div className="text-muted-foreground">{formatDate(t.createdAt)} • {t.serviceCategoryName}</div>
                </div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h3 className="font-display font-semibold text-sm flex items-center gap-2 mb-3"><FileSignature className="h-4 w-4 text-accent" /> AMC Contracts</h3>
          <div className="space-y-2">
            {contracts.length === 0 ? (
              <div className="text-xs text-muted-foreground py-4">No AMC contracts linked.</div>
            ) : (
              contracts.map((c) => (
                <div key={c.id} onClick={() => navigate(`/amc/contracts/${c.id}`)} className="rounded-md border border-border p-2.5 text-xs cursor-pointer hover:border-primary/50 flex items-center justify-between gap-2">
                  <div>
                    <span className="tech-ref font-semibold text-primary">{c.contractNo}</span> — {c.planNameSnapshot}
                    <div className="text-muted-foreground">{c.startDate} → {c.endDate} • {formatCurrency(c.contractValue)}</div>
                  </div>
                  <StatusBadge status={c.status} />
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
