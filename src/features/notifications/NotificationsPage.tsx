import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, CheckCheck, RefreshCw } from 'lucide-react';
import { db } from '@/database/db';
import { syncNotifications } from '@/domain/notifications';
import { Button, Card, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDateTime } from '@/utils/format';
import { toast } from 'sonner';

export function NotificationsPage() {
  const navigate = useNavigate();
  const [catFilter, setCatFilter] = useState('ALL');
  const notifications = useLiveQuery(() => db.notifications.reverse().toArray(), []) || [];

  const filtered = useMemo(
    () => notifications.filter((n) => catFilter === 'ALL' || n.category === catFilter),
    [notifications, catFilter]
  );

  const handleMarkAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked as read');
  };

  const handleRefresh = async () => {
    await syncNotifications();
    toast.success('Operational alerts refreshed');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications Centre"
        subtitle="Automatically generated local operational alerts for safety reviews, renewals, unassigned tickets and low stock."
        badge={`${notifications.filter((n) => !n.read).length} unread`}
        actions={
          <>
            <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="h-8 w-36 text-xs">
              <option value="ALL">All Categories</option>
              <option value="Safety">Safety</option>
              <option value="Service">Service</option>
              <option value="AMC">AMC</option>
              <option value="Inventory">Inventory</option>
            </Select>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Alerts
            </Button>
            <Button size="sm" onClick={handleMarkAllRead}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
            </Button>
          </>
        }
      />

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <Card className="py-12 text-center text-muted-foreground">
            <Bell className="h-8 w-8 mx-auto mb-2 opacity-40" />
            No notifications in this category.
          </Card>
        ) : (
          filtered.map((n) => (
            <Card
              key={n.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 transition-colors ${
                !n.read ? 'border-primary/40 bg-primary/[0.03]' : ''
              }`}
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <StatusBadge status={n.priority === 'High' ? 'Urgent Review' : n.category} />
                  <span className="font-semibold text-sm text-foreground">{n.title}</span>
                </div>
                <p className="text-xs text-muted-foreground">{n.message}</p>
                <div className="text-[11px] text-muted-foreground">{formatDateTime(n.createdAt)}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!n.read && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => db.notifications.update(n.id, { read: true })}
                  >
                    Mark read
                  </Button>
                )}
                {n.linkPath && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      db.notifications.update(n.id, { read: true });
                      navigate(n.linkPath!);
                    }}
                  >
                    Open →
                  </Button>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
