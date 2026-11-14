import { useEffect, useMemo, useState } from 'react';
import { Calculator, RefreshCw, Save, ShieldCheck } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ErrorPanel,
  Field,
  PageHeader,
  Spinner,
  TextInput,
} from '../components/ui';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { api, errorMessage } from '../lib/api';
import { formatMoney } from '../lib/format';
import { useAsyncData } from '../lib/hooks';
import { canEditSettings } from '../lib/permissions';
import type { Settings } from '../lib/types';

type Form = {
  commissionPct: string;
  processingPct: string;
  minGhs: string;
  maxGhs: string;
  supportEmail: string;
  supportPhone: string;
};

function toForm(settings: Settings): Form {
  return {
    commissionPct: (settings.commissionRate * 100).toString(),
    processingPct: (settings.processingRate * 100).toString(),
    minGhs: (settings.minGiftPesewas / 100).toString(),
    maxGhs: (settings.maxGiftPesewas / 100).toString(),
    supportEmail: settings.supportEmail,
    supportPhone: settings.supportPhone,
  };
}

export function SettingsPage() {
  const { role } = useAuth();
  const toast = useToast();
  const settings = useAsyncData(async () => (await api.get<Settings>('/admin/settings')).data, []);
  const [form, setForm] = useState<Form | null>(null);
  const [sample, setSample] = useState('100');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const editable = canEditSettings(role);

  useEffect(() => {
    if (settings.data) setForm(toForm(settings.data));
  }, [settings.data]);

  const quote = useMemo(() => {
    const gift = Math.round((Number(sample) || 0) * 100);
    const commissionBps = Math.round((Number(form?.commissionPct) || 0) * 100);
    const processingBps = Math.round((Number(form?.processingPct) || 0) * 100);
    const commission = Math.round((gift * commissionBps) / 10000);
    const processing = Math.round(((gift + commission) * processingBps) / 10000);
    return { gift, commission, processing, total: gift + commission + processing };
  }, [form, sample]);

  const save = async () => {
    if (!form) return;
    setBusy(true);
    setError(null);
    try {
      const commissionRate = Number(form.commissionPct) / 100;
      const processingRate = Number(form.processingPct) / 100;
      const minGiftPesewas = Math.round(Number(form.minGhs) * 100);
      const maxGiftPesewas = Math.round(Number(form.maxGhs) * 100);
      if (!Number.isFinite(commissionRate) || commissionRate < 0 || commissionRate > 0.5) {
        throw new Error('Commission must be between 0% and 50%.');
      }
      if (!Number.isFinite(processingRate) || processingRate < 0 || processingRate > 0.2) {
        throw new Error('Processing rate must be between 0% and 20%.');
      }
      if (minGiftPesewas > maxGiftPesewas) throw new Error('The minimum gift cannot exceed the maximum gift.');
      const { data } = await api.patch<Settings>('/admin/settings', {
        commissionRate,
        processingRate,
        minGiftPesewas,
        maxGiftPesewas,
        supportEmail: form.supportEmail.trim(),
        supportPhone: form.supportPhone.trim(),
      });
      setForm(toForm(data));
      toast.push('Platform settings saved. New checkouts use these rates.', 'success');
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Platform settings"
        description="Fees, gift limits and support contact details. Every change is audited."
        actions={
          <Button
            variant="secondary"
            icon={<RefreshCw size={15} />}
            onClick={() => {
              settings.reload();
              setError(null);
            }}
            loading={settings.loading}
          >
            Refresh
          </Button>
        }
      />

      {settings.error ? (
        <ErrorPanel message={errorMessage(settings.error)} onRetry={settings.reload} />
      ) : !form ? (
        <Card>
          <Spinner label="Loading settings…" />
        </Card>
      ) : (
        <div className="settings-grid">
          <Card>
            <div className="table-head">
              <div>
                <h2>Fees &amp; limits</h2>
                <p>Quotes shown in the app are computed from these values.</p>
              </div>
              <Badge tone={editable ? 'success' : 'neutral'}>{editable ? 'Editable' : 'Read only'}</Badge>
            </div>
            <div className="form-stack">
              <div className="form-grid">
                <Field label="Commission rate (%)" hint="Platform share of each gift. Default 10%.">
                  <TextInput
                    type="number"
                    step="0.01"
                    min={0}
                    max={50}
                    value={form.commissionPct}
                    disabled={!editable}
                    onChange={(event) => setForm({ ...form, commissionPct: event.target.value })}
                  />
                </Field>
                <Field label="Processing rate (%)" hint="Applied to gift + commission. Default 1.95%.">
                  <TextInput
                    type="number"
                    step="0.01"
                    min={0}
                    max={20}
                    value={form.processingPct}
                    disabled={!editable}
                    onChange={(event) => setForm({ ...form, processingPct: event.target.value })}
                  />
                </Field>
              </div>
              <div className="form-grid">
                <Field label="Minimum gift (GHS)">
                  <TextInput
                    type="number"
                    step="0.01"
                    min={1}
                    value={form.minGhs}
                    disabled={!editable}
                    onChange={(event) => setForm({ ...form, minGhs: event.target.value })}
                  />
                </Field>
                <Field label="Maximum gift (GHS)">
                  <TextInput
                    type="number"
                    step="0.01"
                    min={1}
                    value={form.maxGhs}
                    disabled={!editable}
                    onChange={(event) => setForm({ ...form, maxGhs: event.target.value })}
                  />
                </Field>
              </div>
              <div className="form-grid">
                <Field label="Support email">
                  <TextInput
                    type="email"
                    value={form.supportEmail}
                    disabled={!editable}
                    onChange={(event) => setForm({ ...form, supportEmail: event.target.value })}
                  />
                </Field>
                <Field label="Support phone">
                  <TextInput
                    value={form.supportPhone}
                    disabled={!editable}
                    onChange={(event) => setForm({ ...form, supportPhone: event.target.value })}
                  />
                </Field>
              </div>
              {error ? <div className="form-error">{error}</div> : null}
              {editable ? (
                <div className="row row-end">
                  <Button icon={<Save size={15} />} onClick={() => void save()} loading={busy}>
                    Save settings
                  </Button>
                </div>
              ) : (
                <p className="small muted">Only a super admin can change these values.</p>
              )}
            </div>
          </Card>

          <div className="settings-side">
            <Card>
              <div className="table-head">
                <div>
                  <h2>Live quote preview</h2>
                  <p>Exactly how a checkout is priced today.</p>
                </div>
                <Calculator size={18} />
              </div>
              <div className="form-stack">
                <Field label="Sample gift (GHS)">
                  <TextInput type="number" step="0.01" min={1} value={sample} onChange={(event) => setSample(event.target.value)} />
                </Field>
                <dl className="quote-list">
                  <div>
                    <dt>Gift to recipient</dt>
                    <dd>{formatMoney(quote.gift)}</dd>
                  </div>
                  <div>
                    <dt>Commission ({form.commissionPct || 0}%)</dt>
                    <dd>{formatMoney(quote.commission)}</dd>
                  </div>
                  <div>
                    <dt>Processing ({form.processingPct || 0}%)</dt>
                    <dd>{formatMoney(quote.processing)}</dd>
                  </div>
                  <div className="quote-total">
                    <dt>Customer pays</dt>
                    <dd>{formatMoney(quote.total)}</dd>
                  </div>
                </dl>
                <p className="small muted">
                  Processing is charged on the gift plus commission. The recipient always receives the full gift amount.
                </p>
              </div>
            </Card>

            <Card className="notice-card">
              <ShieldCheck size={18} />
              <div>
                <strong>Existing payments are safe</strong>
                <p className="small muted">
                  A transaction stores its own fee snapshot at checkout. Changing rates here never rewrites completed payments.
                </p>
              </div>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
