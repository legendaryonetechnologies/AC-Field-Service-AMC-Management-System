import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, AirVent, Ticket, Users, FileSignature, Box, Compass, ReceiptText } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { ALL_NAV_ITEMS } from '@/config/navigation';
import { hasPermission } from '@/config/roles';

interface SearchResult {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  path: string;
  icon: typeof Search;
}

export function CommandPalette() {
  const { commandPaletteOpen, setCommandPaletteOpen, activeRoleId } = useAppStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const customers = useLiveQuery(() => db.customers.limit(200).toArray(), []);
  const equipment = useLiveQuery(() => db.equipment.limit(300).toArray(), []);
  const tickets = useLiveQuery(() => db.serviceTickets.limit(250).toArray(), []);
  const contracts = useLiveQuery(() => db.amcContracts.limit(100).toArray(), []);
  const parts = useLiveQuery(() => db.spareParts.limit(100).toArray(), []);
  const invoices = useLiveQuery(() => db.invoices.limit(150).toArray(), []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!commandPaletteOpen);
      } else if (e.key === 'Escape' && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [commandPaletteOpen, setCommandPaletteOpen]);

  const results = useMemo<SearchResult[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResult[] = [];

    const navMatches = ALL_NAV_ITEMS.filter(
      (n) => !n.requiredPermission || hasPermission(activeRoleId, n.requiredPermission)
    )
      .filter((n) => !q || n.label.toLowerCase().includes(q))
      .slice(0, q ? 6 : 8)
      .map((n) => ({
        id: `nav-${n.path}`,
        group: 'Pages',
        title: n.label,
        subtitle: n.path,
        path: n.path,
        icon: Compass,
      }));
    list.push(...navMatches);

    if (q.length >= 2) {
      (tickets || [])
        .filter((t) => t.ticketNo.toLowerCase().includes(q) || t.complaintCategory.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((t) =>
          list.push({
            id: `tkt-${t.id}`,
            group: 'Service Tickets',
            title: t.ticketNo,
            subtitle: `${t.complaintCategory} • ${t.status}`,
            path: `/tickets/${t.id}`,
            icon: Ticket,
          })
        );

      (equipment || [])
        .filter((e) => e.equipmentId.toLowerCase().includes(q) || e.serialRef.toLowerCase().includes(q) || e.brandName.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((e) =>
          list.push({
            id: `eq-${e.id}`,
            group: 'AC Equipment',
            title: `${e.equipmentId} — ${e.brandName}`,
            subtitle: `${e.category} • ${e.coolingCapacity} • ${e.serialRef}`,
            path: `/equipment/${e.id}`,
            icon: AirVent,
          })
        );

      (customers || [])
        .filter((c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q))
        .slice(0, 5)
        .forEach((c) =>
          list.push({
            id: `cust-${c.id}`,
            group: 'Customers',
            title: c.name,
            subtitle: `${c.code} • ${c.city}`,
            path: `/customers/${c.id}`,
            icon: Users,
          })
        );

      (contracts || [])
        .filter((c) => c.contractNo.toLowerCase().includes(q) || c.planNameSnapshot.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((c) =>
          list.push({
            id: `amc-${c.id}`,
            group: 'AMC Contracts',
            title: c.contractNo,
            subtitle: `${c.planNameSnapshot} • ${c.status}`,
            path: `/amc/contracts/${c.id}`,
            icon: FileSignature,
          })
        );

      (parts || [])
        .filter((p) => p.partCode.toLowerCase().includes(q) || p.name.toLowerCase().includes(q))
        .slice(0, 4)
        .forEach((p) =>
          list.push({
            id: `prt-${p.id}`,
            group: 'Spare Parts',
            title: `${p.partCode} — ${p.name}`,
            subtitle: `${p.category} • ₹${p.sellingPrice}`,
            path: '/parts',
            icon: Box,
          })
        );

      if (hasPermission(activeRoleId, 'finance.view')) {
        (invoices || [])
          .filter((i) => i.invoiceNo.toLowerCase().includes(q))
          .slice(0, 4)
          .forEach((i) =>
            list.push({
              id: `inv-${i.id}`,
              group: 'Invoices',
              title: i.invoiceNo,
              subtitle: `${i.invoiceKind} • ₹${i.totalAmount} • ${i.status}`,
              path: i.invoiceKind === 'AMC' ? '/amc-invoices' : '/service-invoices',
              icon: ReceiptText,
            })
          );
      }
    }

    return list;
  }, [query, customers, equipment, tickets, contracts, parts, invoices, activeRoleId]);

  if (!commandPaletteOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0D1924]/60 backdrop-blur-[2px] flex items-start justify-center pt-[12vh] px-3"
      onClick={() => setCommandPaletteOpen(false)}
    >
      <div
        className="panel-card w-full max-w-xl shadow-elevated overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Global Command Search"
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
          <Search className="h-4 w-4 text-muted-foreground shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tickets (LEO-SVC-0128), AC units (LEO-AC-0042), customers, AMC, pages..."
            className="w-full bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground"
          />
          <kbd className="hidden sm:inline-block rounded border border-border px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
            ESC
          </kbd>
        </div>
        <div className="max-h-[55vh] overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="py-8 text-center text-sm text-muted-foreground">
              No matching records found for “{query}”.
            </div>
          ) : (
            results.map((r) => {
              const Icon = r.icon;
              return (
                <button
                  key={r.id}
                  onClick={() => {
                    navigate(r.path);
                    setCommandPaletteOpen(false);
                    setQuery('');
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-left hover:bg-surface-secondary transition-colors"
                >
                  <div className="h-8 w-8 rounded-md bg-surface-secondary flex items-center justify-center text-primary shrink-0">
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-foreground truncate">{r.title}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{r.subtitle}</div>
                  </div>
                  <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-surface-secondary text-muted-foreground shrink-0">
                    {r.group}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
