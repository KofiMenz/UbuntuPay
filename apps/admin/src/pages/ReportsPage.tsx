import { useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorPanel,
  Field,
  PageHeader,
  SimulatedBadge,
  Spinner,
  TextInput,
} from '../components/ui';
import { useToast } from '../components/ToastProvider';
import { api, errorMessage } from '../lib/api';
import { addDays, formatDate, formatMoney, formatMoneyCompact, isoDate } from '../lib/format';
import { useAsyncData } from '../lib/hooks';
import type { FinancialReport } from '../lib/types';

type Applied = { from: string; to: string; includeSimulated: boolean };

function defaults(): Applied {
  return { from: isoDate(addDays(-30)), to: isoDate(new Date()), includeSimulated: false };
}

export function ReportsPage() {
  const toast = useToast();
  const [draft, setDraft] = useState<Applied>(defaults());
  const [applied, setApplied] = useState<Applied>(defaults());
  const [refreshKey, setRefreshKey] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const report = useAsyncData(
    async () =>
      (
        await api.get<FinancialReport>('/admin/reports/financial', {
          from: applied.from,
          to: applied.to,
          includeSimulated: applied.includeSimulated,
          format: 'json',
        })
      ).data,
    [applied, refreshKey],
  );

  const data = report.data;
  const summary = data?.summary;

  const download = async () => {
    setDownloading(true);
    setDownloadError(null);
    const query = new URLSearchParams({
      from: applied.from,
      to: applied.to,
      includeSimulated: String(applied.includeSimulated),
      format: 'csv',
    });
    try {
      await api.download(`/admin/reports/financial?${query.toString()}`, 'ubuntupay-financial-report.csv');
      toast.push('CSV downloaded. It opens with the simulated column included.', 'success');
    } catch (caught) {
      setDownloadError(errorMessage(caught));
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Insights"
        title="Financial reports"
        description="Gross collections, commission, processing fees and net recipient value for a chosen period."
        actions={
          <div className="row">
            <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={report.loading}>
              Refresh
            </Button>
            <Button icon={<Download size={15} />} onClick={() => void download()} loading={downloading}>
              Download CSV
            </Button>
          </div>
        }
      />

      <Card className="report-filters">
        <div className="form-grid">
          <Field label="From">
            <TextInput type="date" value={draft.from} max={draft.to} onChange={(event) => setDraft({ ...draft, from: event.target.value })} />
          </Field>
          <Field label="To">
            <TextInput type="date" value={draft.to} min={draft.from} onChange={(event) => setDraft({ ...draft, to: event.target.value })} />
          </Field>
        </div>
        <div className="row" style={{ justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <label className="check-row">
            <input
              type="checkbox"
              checked={draft.includeSimulated}
              onChange={(event) => setDraft({ ...draft, includeSimulated: event.target.checked })}
            />
            <span>Include simulated payments (clearly flagged in exports)</span>
          </label>
          <Button
            onClick={() => setApplied(draft)}
            disabled={!draft.from || !draft.to || draft.from > draft.to}
          >
            Run report
          </Button>
        </div>
        {downloadError ? <div className="form-error">{downloadError}</div> : null}
      </Card>

      {report.error ? (
        <ErrorPanel message={errorMessage(report.error)} onRetry={report.reload} />
      ) : report.loading && !data ? (
        <Card>
          <Spinner label="Preparing report…" />
        </Card>
      ) : data && summary ? (
        <>
          <div className="report-heading">
            <div>
              <h2>
                {formatDate(data.from)} – {formatDate(data.to)}
              </h2>
              <p>
                {summary.transactionCount} successful payments · {data.includeSimulated ? 'including simulated' : 'real payments only'}
              </p>
            </div>
            <Badge tone={data.includeSimulated ? 'gold' : 'success'}>{data.includeSimulated ? 'Mixed reporting' : 'Real revenue'}</Badge>
          </div>

          <div className="stat-grid">
            <Card className="stat-card stat-purple">
              <div className="stat-card-top">
                <span className="stat-label">Gross collections</span>
              </div>
              <div className="stat-value">{formatMoneyCompact(summary.grossPesewas)}</div>
              <div className="stat-hint">{formatMoney(summary.grossPesewas)} total charged</div>
            </Card>
            <Card className="stat-card stat-gold">
              <div className="stat-card-top">
                <span className="stat-label">Commission</span>
              </div>
              <div className="stat-value">{formatMoneyCompact(summary.commissionPesewas)}</div>
              <div className="stat-hint">Platform share of the gift amount</div>
            </Card>
            <Card className="stat-card stat-blue">
              <div className="stat-card-top">
                <span className="stat-label">Processing fees</span>
              </div>
              <div className="stat-value">{formatMoneyCompact(summary.processingFeesPesewas)}</div>
              <div className="stat-hint">Payment processing recovered from customers</div>
            </Card>
            <Card className="stat-card stat-green">
              <div className="stat-card-top">
                <span className="stat-label">Net to recipients</span>
              </div>
              <div className="stat-value">{formatMoneyCompact(summary.netPesewas)}</div>
              <div className="stat-hint">Gift value owed to recipients</div>
            </Card>
          </div>

          {summary.simulatedGrossPesewas > 0 ? (
            <div className="simulated-strip">
              <Badge tone="gold">Simulated</Badge>
              {formatMoney(summary.simulatedGrossPesewas)} of this range is simulated and never represented as real revenue.
            </div>
          ) : null}

          <Card className="table-card" style={{ marginTop: 16 }}>
            <div className="table-head">
              <div>
                <h2>Payment ledger</h2>
                <p>{data.rows.length > 50 ? `Showing the first 50 of ${data.rows.length} rows. The CSV includes every row.` : `${data.rows.length} rows in this range.`}</p>
              </div>
            </div>
            {data.rows.length === 0 ? (
              <EmptyState title="No successful payments in this range" description="Choose a wider date range or include simulated payments." />
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Paid</th>
                      <th>Reference</th>
                      <th>Customer</th>
                      <th>Gift</th>
                      <th>Commission</th>
                      <th>Processing</th>
                      <th>Gross</th>
                      <th>Net</th>
                      <th>Mode</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.slice(0, 50).map((row) => (
                      <tr key={row.reference}>
                        <td className="cell-muted">{formatDate(row.paidAt)}</td>
                        <td>
                          <div className="cell-stack">
                            <span className="ref">{row.reference}</span>
                            <span className="cell-muted">{row.messageReference}</span>
                          </div>
                        </td>
                        <td>
                          <div className="cell-stack">
                            <strong>{row.customer}</strong>
                            <span>{row.email}</span>
                          </div>
                        </td>
                        <td>{formatMoney(row.giftPesewas)}</td>
                        <td>{formatMoney(row.commissionPesewas)}</td>
                        <td>{formatMoney(row.processingFeePesewas)}</td>
                        <td>
                          <strong>{formatMoney(row.grossPesewas)}</strong>
                        </td>
                        <td>{formatMoney(row.netPesewas)}</td>
                        <td>{row.simulated ? <SimulatedBadge simulated /> : <Badge tone="success">Real</Badge>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : null}
    </div>
  );
}
