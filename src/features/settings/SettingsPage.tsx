import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Upload, RotateCcw, Save, AlertTriangle } from 'lucide-react';
import { db } from '@/database/db';
import { downloadBackupJson, resetDemoDatabase, validateAndRestoreBackup } from '@/database/backup';
import { Button, Card, Field, Input, PageHeader } from '@/components/ui/primitives';
import { toast } from 'sonner';

export function SettingsPage({ initialTab = 'settings' }: { initialTab?: 'settings' | 'backup' }) {
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const [form, setForm] = useState({
    shortName: 'LEO ClimateCare',
    taxRatePercent: 18,
    renewalReminderDays: 30,
    travelBufferMinutes: 20,
    defaultMaxDailyHours: 8,
    supportPhone: '',
    supportEmail: '',
  });
  const [resetText, setResetText] = useState('');

  useEffect(() => {
    if (settings) {
      setForm({
        shortName: settings.shortName,
        taxRatePercent: settings.taxRatePercent,
        renewalReminderDays: settings.renewalReminderDays,
        travelBufferMinutes: settings.travelBufferMinutes,
        defaultMaxDailyHours: settings.defaultMaxDailyHours,
        supportPhone: settings.supportPhone,
        supportEmail: settings.supportEmail,
      });
    }
  }, [settings]);

  const handleSave = async () => {
    await db.settings.update('default', {
      ...form,
      updatedAt: new Date().toISOString(),
    });
    toast.success('Application settings saved to IndexedDB.');
  };

  const handleRestoreFile = async (file?: File) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await validateAndRestoreBackup(parsed);
      if (res.success) toast.success(res.message);
      else toast.error(res.message);
    } catch {
      toast.error('Could not parse backup JSON file.');
    }
  };

  const handleReset = async () => {
    const res = await resetDemoDatabase(resetText);
    if (res.success) {
      toast.success(res.message);
      setResetText('');
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title={initialTab === 'backup' ? 'Backup, Restore & Data Reset' : 'System Settings & Configuration'}
        subtitle="Browser-local persistence using Dexie.js IndexedDB. Changes take effect immediately across the workspace."
      />

      {initialTab === 'settings' && (
        <Card className="space-y-4">
          <h3 className="font-display font-semibold text-base">Operational &amp; Billing Policies</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Product Short Name">
              <Input value={form.shortName} onChange={(e) => setForm({ ...form, shortName: e.target.value })} />
            </Field>
            <Field label="Demonstration Tax Rate (%)">
              <Input type="number" value={form.taxRatePercent} onChange={(e) => setForm({ ...form, taxRatePercent: Number(e.target.value) })} />
            </Field>
            <Field label="AMC Renewal Reminder Threshold (Days)">
              <Input type="number" value={form.renewalReminderDays} onChange={(e) => setForm({ ...form, renewalReminderDays: Number(e.target.value) })} />
            </Field>
            <Field label="Default Travel Buffer (Minutes)">
              <Input type="number" value={form.travelBufferMinutes} onChange={(e) => setForm({ ...form, travelBufferMinutes: Number(e.target.value) })} />
            </Field>
            <Field label="Max Daily Technician Hours">
              <Input type="number" value={form.defaultMaxDailyHours} onChange={(e) => setForm({ ...form, defaultMaxDailyHours: Number(e.target.value) })} />
            </Field>
            <Field label="Support Contact Placeholder">
              <Input value={form.supportPhone} onChange={(e) => setForm({ ...form, supportPhone: e.target.value })} />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button onClick={handleSave}>
              <Save className="h-4 w-4" /> Save Settings
            </Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="space-y-3">
          <h3 className="font-display font-semibold text-base">JSON Backup &amp; Restore</h3>
          <p className="text-xs text-muted-foreground">
            Export the entire versioned IndexedDB database to a local JSON file, or restore a validated backup transactionally.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={async () => { await downloadBackupJson(); toast.success('Backup JSON downloaded'); }}>
              <Download className="h-3.5 w-3.5" /> Export Backup JSON
            </Button>
            <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-border text-xs font-medium cursor-pointer hover:bg-surface-secondary">
              <Upload className="h-3.5 w-3.5" /> Restore Backup
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => handleRestoreFile(e.target.files?.[0])}
              />
            </label>
          </div>
        </Card>

        <Card className="space-y-3 border-[#C54A4A]/40">
          <h3 className="font-display font-semibold text-base flex items-center gap-2 text-[#C54A4A]">
            <AlertTriangle className="h-4 w-4" /> Reset Demonstration Data
          </h3>
          <p className="text-xs text-muted-foreground">
            Re-seeds all tables to their initial fictional state. Type <strong className="font-mono">RESET</strong> to confirm.
          </p>
          <div className="flex gap-2">
            <Input
              value={resetText}
              onChange={(e) => setResetText(e.target.value)}
              placeholder="Type RESET"
              className="h-8 text-xs font-mono"
            />
            <Button size="sm" variant="danger" onClick={handleReset}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
