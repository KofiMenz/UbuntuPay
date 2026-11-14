import { useState } from 'react';
import { CheckCheck, ExternalLink, RefreshCw, RotateCcw } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorPanel,
  Field,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  SimulatedBadge,
  Spinner,
  StatusBadge,
  Tabs,
  TextArea,
} from '../components/ui';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { api, errorMessage } from '../lib/api';
import { formatDateTime, formatRelative, networkLabel } from '../lib/format';
import { useAsyncData, useDebouncedValue } from '../lib/hooks';
import { canManageDeliveries } from '../lib/permissions';
import type { Delivery, DeliveryStatus, PageMeta } from '../lib/types';

const TABS: Array<{ value: DeliveryStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All paid' },
  { value: 'PAYMENT_CONFIRMED', label: 'Payment confirmed' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'SENT', label: 'Sent' },
  { value: 'DELIVERED', label: 'Delivered' },
  { value: 'FAILED', label: 'Failed' },
];

export function DeliveriesPage() {
  const { role } = useAuth();
  const toast = useToast();
  const [status, setStatus] = useState<DeliveryStatus | 'ALL'>('ALL');
  const [mode, setMode] = useState<'' | 'false' | 'true'>('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [delivering, setDelivering] = useState<Delivery | null>(null);
  const [proofNote, setProofNote] = useState('');
  const [markError, setMarkError] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);

  const deliveries = useAsyncData(
    () =>
      api.get<Delivery[]>('/admin/deliveries', {
        page,
        limit: 20,
        status: status === 'ALL' ? undefined : status,
        simulated: mode === '' ? undefined : mode,
        search: search || undefined,
      }),
    [page, status, mode, search, refreshKey],
  );

  const rows = deliveries.data?.data ?? [];
  const meta = deliveries.data?.meta as unknown as PageMeta | undefined;
  const writable = canManageDeliveries(role);

  const retry = async (delivery: Delivery) => {
    setBusyId(delivery.id);
    try {
      const { data } = await api.post<{ status: string }>(`/admin/deliveries/messages/${delivery.id}/retry-delivery`);
      toast.push(`Delivery retried — now ${data.status.toLowerCase().replace(/_/g, ' ')}.`, 'success');
      setRefreshKey((value) => value + 1);
    } catch (caught) {
      toast.push(errorMessage(caught), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const submitDelivered = async () => {
    if (!delivering) return;
    if (proofNote.trim().length < 5) {
      setMarkError('Record how delivery was confirmed.');
      return;
    }
    setMarking(true);
    setMarkError(null);
    try {
      await api.post(`/admin/deliveries/messages/${delivering.id}/mark-delivered`, { proofNote: proofNote.trim() });
      toast.push('Delivery confirmed with recorded proof.', 'success');
      setDelivering(null);
      setProofNote('');
      setRefreshKey((value) => value + 1);
    } catch (caught) {
      setMarkError(errorMessage(caught));
    } finally {
      setMarking(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Delivery monitoring"
        description="Messages remain Sent until a real delivery receipt arrives. Support can confirm delivery only with recorded proof."
        actions={
          <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={deliveries.loading}>
            Refresh
          </Button>
        }
      />

      <div className="stat-grid stat-grid-compact">
        <Card className="mini-stat">
          <span>Delivery state is receipt-driven</span>
          <strong>Sent ≠ delivered</strong>
        </Card>
        <Card className="mini-stat">
          <span>Simulated messages</span>
          <strong>Never real SMS</strong>
        </Card>
        <Card className="mini-stat">
          <span>Manual confirmations</span>
          <strong>Proof required</strong>
        </Card>
      </div>

      <Card className="table-card">
        <div className="filter-row">
          <SearchInput
            value={searchInput}
            onChange={(value) => {
              setSearchInput(value);
              setPage(1);
            }}
            placeholder="Search reference, recipient or delivery reference"
          />
          <Select
            value={mode}
            onChange={(event) => {
              setMode(event.target.value as '' | 'false' | 'true');
              setPage(1);
            }}
            aria-label="Delivery mode"
          >
            <option value="">All modes</option>
            <option value="false">Real only</option>
            <option value="true">Simulated only</option>
          </Select>
        </div>

        <Tabs
          tabs={TABS}
          active={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />

        {deliveries.error ? (
          <ErrorPanel message={errorMessage(deliveries.error)} onRetry={deliveries.reload} />
        ) : deliveries.loading && !deliveries.data ? (
          <Spinner label="Loading deliveries…" />
        ) : rows.length === 0 ? (
          <EmptyState title="No deliveries match" description="Only paid messages appear here. Adjust the filters to widen the view." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Message</th>
                  <th>Recipient</th>
                  <th>Delivery</th>
                  <th>Latest event</th>
                  <th>Updated</th>
                  {writable ? <th aria-label="Actions" /> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((delivery) => {
                  const actionable = delivery.status !== 'DELIVERED' && delivery.status !== 'REFUNDED';
                  return (
                    <tr key={delivery.id}>
                      <td>
                        <div className="cell-stack">
                          <span className="ref">{delivery.reference}</span>
                          <span>{delivery.subject}</span>
                          <SimulatedBadge simulated={delivery.isSimulated} />
                        </div>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <strong>{delivery.recipient}</strong>
                          <span>{delivery.recipientPhone}</span>
                          <span className="cell-muted">{networkLabel(delivery.network)}</span>
                        </div>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <StatusBadge status={delivery.deliveryStatus} />
                          {delivery.deliveryReference && delivery.status !== 'REFUNDED' ? (
                            <a className="inline-link" href={`/m/${delivery.deliveryReference}`} target="_blank" rel="noreferrer">
                              {delivery.deliveryReference} <ExternalLink size={12} />
                            </a>
                          ) : (
                            <span className="cell-muted">{delivery.deliveryReference ?? 'No page yet'}</span>
                          )}
                          {delivery.failureReason ? <span className="cell-danger">{delivery.failureReason}</span> : null}
                        </div>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <span>{delivery.lastEvent?.note ?? 'Awaiting a delivery event'}</span>
                          <span className="cell-muted">
                            {delivery.lastEvent ? `${delivery.lastEvent.source} · ${formatRelative(delivery.lastEvent.createdAt)}` : '—'}
                          </span>
                        </div>
                      </td>
                      <td className="cell-muted">{formatDateTime(delivery.updatedAt)}</td>
                      {writable ? (
                        <td>
                          <div className="row row-end" style={{ gap: 6 }}>
                            {actionable ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                icon={<RotateCcw size={14} />}
                                loading={busyId === delivery.id}
                                onClick={() => void retry(delivery)}
                              >
                                Retry
                              </Button>
                            ) : null}
                            {delivery.status !== 'DELIVERED' && delivery.status !== 'REFUNDED' ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                icon={<CheckCheck size={14} />}
                                onClick={() => {
                                  setDelivering(delivery);
                                  setProofNote('');
                                  setMarkError(null);
                                }}
                              >
                                Confirm
                              </Button>
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {meta ? <Pagination meta={meta} onChange={setPage} busy={deliveries.loading} /> : null}
      </Card>

      <Modal
        open={Boolean(delivering)}
        onClose={() => setDelivering(null)}
        title="Confirm delivery"
        subtitle={delivering ? `${delivering.recipient} · ${delivering.reference}` : undefined}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDelivering(null)} disabled={marking}>
              Cancel
            </Button>
            <Button onClick={() => void submitDelivered()} loading={marking} icon={<CheckCheck size={15} />}>
              Mark delivered
            </Button>
          </>
        }
      >
        <div className="form-stack">
          <div className="notice notice-warn">
            <span>
              Only confirm after receiving proof — for example a delivery receipt, or confirmation from the recipient. The note is
              recorded in the audit trail.
            </span>
          </div>
          {delivering?.isSimulated ? (
            <div className="notice">
              <SimulatedBadge simulated />
              <span>This message is simulated. Confirming marks a simulated delivery only.</span>
            </div>
          ) : null}
          <Field label="Proof note" hint="Describe the receipt or confirmation received. At least 5 characters.">
            <TextArea
              rows={3}
              value={proofNote}
              onChange={(event) => setProofNote(event.target.value)}
              placeholder="e.g. SMS delivery receipt DLR-84920 received from provider at 14:32."
              autoFocus
            />
          </Field>
          {markError ? <div className="form-error">{markError}</div> : null}
        </div>
      </Modal>
    </div>
  );
}
