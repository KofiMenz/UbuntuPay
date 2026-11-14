import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  Banknote,
  LifeBuoy,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  TrendingUp,
  Triangle,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../auth/AuthProvider';
import { Donut, TrendChart } from '../components/charts';
import { Badge, Button, Card, ErrorPanel, PageHeader, SimulatedBadge, Spinner, StatusBadge } from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { formatDate, formatMoney, formatMoneyCompact, formatRelative } from '../lib/format';
import { useAsyncData } from '../lib/hooks';
import { canViewSupport } from '../lib/permissions';
import type { Delivery, PageMeta, Refund, Stats, Ticket, Transaction } from '../lib/types';

type Range = '7d' | '30d' | '90d';

function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardPage() {
  const { user, role } = useAuth();
  const [range, setRange] = useState<Range>('30d');

  const stats = useAsyncData(async () => (await api.get<Stats>('/admin/stats', { range })).data, [range]);

  const overview = useAsyncData(async () => {
    const [failedDeliveries, refunds, tickets, recent] = await Promise.all([
      api.get<Delivery[]>('/admin/deliveries', { status: 'FAILED', limit: 1 }).then((result) => (result.meta as unknown as PageMeta)?.total ?? 0),
      api
        .get<Refund[]>('/admin/refunds', { status: 'REQUESTED', limit: 1 })
        .then((result) => (result.meta as unknown as PageMeta)?.total ?? 0)
        .catch(() => 0),
      canViewSupport(role)
        ? api
            .get<Ticket[]>('/admin/support/tickets', { status: 'OPEN', limit: 1 })
            .then((result) => (result.meta as unknown as PageMeta)?.total ?? 0)
            .catch(() => 0)
        : Promise.resolve(0),
      api.get<Transaction[]>('/admin/transactions', { limit: 5 }).then((result) => result.data),
    ]);
    return { failedDeliveries, refunds, tickets, recent };
  }, [role]);

  const data = stats.data;
  const firstName = user?.fullName.split(/\s+/)[0] ?? 'there';

  return (
    <div>
      <PageHeader
        eyebrow="Operations overview"
        title={`${greeting()}, ${firstName}.`}
        description={`A live view of UbuntuPay for ${formatDate(new Date())}. Simulated activity is always separated from real revenue.`}
        actions={
          <div className="row">
            <div className="segmented" role="group" aria-label="Reporting range">
              {(['7d', '30d', '90d'] as Range[]).map((value) => (
                <button
                  key={value}
                  type="button"
                  className={`segment ${range === value ? 'segment-active' : ''}`}
                  onClick={() => setRange(value)}
                >
                  {value === '7d' ? '7 days' : value === '30d' ? '30 days' : '90 days'}
                </button>
              ))}
            </div>
            <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => stats.reload()} loading={stats.loading}>
              Refresh
            </Button>
          </div>
        }
      />

      {stats.error ? <ErrorPanel message={errorMessage(stats.error)} onRetry={stats.reload} /> : null}

      <div className="stat-grid">
        <Card className="stat-card stat-purple">
          <div className="stat-card-top">
            <span className="stat-label">Real GMV</span>
            <span className="stat-icon">
              <Wallet size={17} />
            </span>
          </div>
          <div className="stat-value">{data ? formatMoneyCompact(data.real.gmvPesewas) : '—'}</div>
          <div className="stat-hint">
            <TrendingUp size={13} /> {data ? `${data.real.count} successful payments` : 'Loading payments'}
          </div>
        </Card>

        <Card className="stat-card stat-gold">
          <div className="stat-card-top">
            <span className="stat-label">Commission earned</span>
            <span className="stat-icon">
              <Banknote size={17} />
            </span>
          </div>
          <div className="stat-value">{data ? formatMoneyCompact(data.real.commissionPesewas) : '—'}</div>
          <div className="stat-hint">Platform revenue after completed refunds</div>
        </Card>

        <Card className="stat-card stat-blue">
          <div className="stat-card-top">
            <span className="stat-label">Net to recipients</span>
            <span className="stat-icon">
              <Send size={17} />
            </span>
          </div>
          <div className="stat-value">{data ? formatMoneyCompact(data.real.netPesewas) : '—'}</div>
          <div className="stat-hint">Gift value released after payment verification</div>
        </Card>

        <Card className="stat-card stat-green">
          <div className="stat-card-top">
            <span className="stat-label">Delivery rate</span>
            <span className="stat-icon">
              <Sparkles size={17} />
            </span>
          </div>
          <div className="stat-value">{data ? `${data.deliveryRate.toFixed(1)}%` : '—'}</div>
          <div className="stat-hint">
            {data ? `${data.messages.delivered} delivered of ${data.messages.paid} paid` : 'Loading deliveries'}
          </div>
        </Card>
      </div>

      {data && data.simulated.count > 0 ? (
        <div className="simulated-strip">
          <Badge tone="gold">Simulated</Badge>
          {formatMoney(data.simulated.gmvPesewas)} across {data.simulated.count} simulated payments in this range.
          This volume is excluded from real revenue and never presented as real money.
        </div>
      ) : null}

      <div className="dashboard-grid" style={{ marginTop: 16 }}>
        <Card className="chart-card">
          <div className="chart-head">
            <div>
              <h2>Payment volume</h2>
              <p>Daily gross value across the selected range</p>
            </div>
            <div className="legend">
              <span className="legend-item">
                <span className="legend-swatch" /> Real
              </span>
              <span className="legend-item">
                <span className="legend-swatch legend-swatch-gold" /> Simulated
              </span>
            </div>
          </div>
          {data ? <TrendChart series={data.series} /> : <Spinner label="Building chart…" />}
        </Card>

        <Card className="delivery-card">
          <div>
            <h2>Delivery health</h2>
            <p>Confirmed deliveries over paid messages</p>
          </div>
          {data ? (
            <>
              <Donut value={data.deliveryRate} label="Delivered" caption={`${data.messages.delivered} of ${data.messages.paid}`} />
              <div className="delivery-meta">
                <div>
                  <span>Messages</span>
                  <strong>{data.messages.total}</strong>
                </div>
                <div>
                  <span>New</span>
                  <strong>{data.messages.new}</strong>
                </div>
                <div>
                  <span>Users</span>
                  <strong>{data.users.total}</strong>
                </div>
              </div>
            </>
          ) : (
            <Spinner />
          )}
        </Card>
      </div>

      <div className="dashboard-grid">
        <Card className="table-card">
          <div className="table-head">
            <div>
              <h2>Recent payments</h2>
              <p>Latest payment attempts across all customers</p>
            </div>
            <Link to="/transactions" className="small" style={{ fontWeight: 700, color: 'var(--purple)' }}>
              View all
            </Link>
          </div>
          {overview.loading ? (
            <Spinner label="Loading payments…" />
          ) : overview.error ? (
            <ErrorPanel message={errorMessage(overview.error)} onRetry={overview.reload} />
          ) : overview.data?.recent.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Customer</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {overview.data.recent.map((transaction) => (
                    <tr key={transaction.id}>
                      <td>
                        <span className="ref">{transaction.reference}</span>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <strong>{transaction.user?.fullName ?? 'Customer'}</strong>
                          <span>{transaction.network ?? '—'}</span>
                        </div>
                      </td>
                      <td>
                        <div className="row" style={{ gap: 6 }}>
                          <strong>{formatMoney(transaction.totalChargedPesewas)}</strong>
                          <SimulatedBadge simulated={transaction.isSimulated} />
                        </div>
                      </td>
                      <td>
                        <StatusBadge status={transaction.status} />
                      </td>
                      <td className="cell-muted">{formatRelative(transaction.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>No payments yet. New payment attempts will appear here.</p>
            </div>
          )}
        </Card>

        <Card className="attention-card">
          <div>
            <h2 className="chart-head" style={{ fontFamily: 'var(--font-display)', fontSize: 20, fontWeight: 400 }}>
              Needs attention
            </h2>
            <p className="small muted" style={{ marginTop: 2 }}>
              Queues that deserve a human eye
            </p>
          </div>
          {overview.loading ? (
            <Spinner />
          ) : (
            <div className="attention-list">
              <Link to="/deliveries?status=FAILED" className="attention-item">
                <span className="attention-icon">
                  <Triangle size={15} />
                </span>
                <span className="attention-copy">
                  <strong>Failed deliveries</strong>
                  <span>Retry or confirm with the recipient</span>
                </span>
                <span className="attention-count">{overview.data?.failedDeliveries ?? 0}</span>
              </Link>
              <Link to="/refunds" className="attention-item">
                <span className="attention-icon" style={{ background: 'var(--blue-100)', color: 'var(--blue)' }}>
                  <RotateCcw size={15} />
                </span>
                <span className="attention-copy">
                  <strong>Refund requests</strong>
                  <span>Awaiting a finance decision</span>
                </span>
                <span className="attention-count">{overview.data?.refunds ?? 0}</span>
              </Link>
              {canViewSupport(role) ? (
                <Link to="/support" className="attention-item">
                  <span className="attention-icon" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
                    <LifeBuoy size={15} />
                  </span>
                  <span className="attention-copy">
                    <strong>Open support tickets</strong>
                    <span>Customers waiting for a reply</span>
                  </span>
                  <span className="attention-count">{overview.data?.tickets ?? 0}</span>
                </Link>
              ) : null}
              <Link to="/payments" className="attention-item">
                <span className="attention-icon" style={{ background: 'var(--purple-100)', color: 'var(--purple)' }}>
                  <ArrowDownRight size={15} />
                </span>
                <span className="attention-copy">
                  <strong>Payment monitoring</strong>
                  <span>Initialized and pending attempts</span>
                </span>
                <span className="attention-count">→</span>
              </Link>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
