import { useState } from 'react';
import { ExternalLink, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorPanel,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  SimulatedBadge,
  Spinner,
  StatusBadge,
  Tabs,
} from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { formatDateTime, formatMoney, networkLabel } from '../lib/format';
import { useAsyncData, useDebouncedValue } from '../lib/hooks';
import type { PageMeta, Transaction, TransactionStatus } from '../lib/types';

const TABS: Array<{ value: TransactionStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All attempts' },
  { value: 'SUCCESS', label: 'Successful' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'INITIALIZED', label: 'Initialized' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'REFUNDED', label: 'Refunded' },
];

export function PaymentsPage() {
  const [status, setStatus] = useState<TransactionStatus | 'ALL'>('ALL');
  const [mode, setMode] = useState<'' | 'false' | 'true'>('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const payments = useAsyncData(
    () =>
      api.get<Transaction[]>('/admin/payments', {
        page,
        limit: 20,
        status: status === 'ALL' ? undefined : status,
        simulated: mode === '' ? undefined : mode,
        search: search || undefined,
      }),
    [page, status, mode, search, refreshKey],
  );

  const list = payments.data?.data ?? [];
  const meta = payments.data?.meta as unknown as PageMeta | undefined;

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Payment monitoring"
        description="Every payment is verified with the provider before a message is released. Client-side confirmation is never trusted."
        actions={
          <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={payments.loading}>
            Refresh
          </Button>
        }
      />

      <div className="notice">
        <ShieldCheck size={16} />
        <span>
          Successful status here reflects server-side verification only. Simulated attempts are labelled and never count as real revenue.
        </span>
      </div>

      <Card className="table-card">
        <div className="filter-row">
          <SearchInput
            value={searchInput}
            onChange={(value) => {
              setSearchInput(value);
              setPage(1);
            }}
            placeholder="Search reference, customer, phone or email"
          />
          <Select
            value={mode}
            onChange={(event) => {
              setMode(event.target.value as '' | 'false' | 'true');
              setPage(1);
            }}
            aria-label="Payment mode"
          >
            <option value="">All payment modes</option>
            <option value="false">Real payments only</option>
            <option value="true">Simulated only</option>
          </Select>
        </div>

        <Tabs
          tabs={TABS.map((tab) => ({ value: tab.value, label: tab.label }))}
          active={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />

        {payments.error ? (
          <ErrorPanel message={errorMessage(payments.error)} onRetry={payments.reload} />
        ) : payments.loading && !payments.data ? (
          <Spinner label="Reading payment attempts…" />
        ) : list.length === 0 ? (
          <EmptyState
            title="No payment attempts match"
            description="Try a different status, mode or search term. New attempts appear here as soon as checkout starts."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Network</th>
                  <th>Charged</th>
                  <th>Status</th>
                  <th>Provider</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {list.map((payment) => (
                  <tr key={payment.id}>
                    <td>
                      <div className="cell-stack">
                        <span className="ref">{payment.reference}</span>
                        <SimulatedBadge simulated={payment.isSimulated} />
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <strong>{payment.user?.fullName ?? 'Customer'}</strong>
                        <span>{payment.user?.email ?? payment.email ?? '—'}</span>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <Badge tone="neutral">{networkLabel(payment.network)}</Badge>
                        <span>{payment.phone ?? '—'}</span>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <strong>{formatMoney(payment.totalChargedPesewas)}</strong>
                        <span>
                          Gift {formatMoney(payment.giftAmountPesewas)} · fee{' '}
                          {formatMoney(payment.commissionPesewas + payment.processingFeePesewas)}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <StatusBadge status={payment.status} />
                        {payment.failureReason ? <span className="cell-danger">{payment.failureReason}</span> : null}
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <span style={{ textTransform: 'capitalize' }}>{payment.provider}</span>
                        {payment.simulated ? (
                          <span className="cell-muted">Local simulator</span>
                        ) : payment.authorizationUrl ? (
                          <a className="inline-link" href={payment.authorizationUrl} target="_blank" rel="noreferrer">
                            Provider checkout <ExternalLink size={12} />
                          </a>
                        ) : (
                          <span className="cell-muted">{payment.providerReference ?? 'No checkout URL'}</span>
                        )}
                      </div>
                    </td>
                    <td className="cell-muted">{formatDateTime(payment.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta ? <Pagination meta={meta} onChange={setPage} busy={payments.loading} /> : null}
      </Card>
    </div>
  );
}
