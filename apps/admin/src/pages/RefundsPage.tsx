import { useState } from 'react';
import { Check, RefreshCw, X } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  ErrorPanel,
  Field,
  Modal,
  PageHeader,
  Pagination,
  SimulatedBadge,
  Spinner,
  StatusBadge,
  Tabs,
  TextArea,
} from '../components/ui';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { api, errorMessage } from '../lib/api';
import { formatDateTime, formatMoney } from '../lib/format';
import { useAsyncData } from '../lib/hooks';
import { canManageFinance } from '../lib/permissions';
import type { PageMeta, Refund, RefundStatus } from '../lib/types';

type Action = 'approve' | 'reject' | 'complete';

const TABS: Array<{ value: RefundStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All refunds' },
  { value: 'REQUESTED', label: 'Requested' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'PROCESSING', label: 'Processing' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'REJECTED', label: 'Rejected' },
];

const COPY: Record<Action, { title: string; verb: string; note: string }> = {
  approve: {
    title: 'Approve this refund?',
    verb: 'Approve',
    note: 'Approval records the decision but does not move money. Complete it afterwards.',
  },
  reject: {
    title: 'Reject this refund?',
    verb: 'Reject',
    note: 'The customer is notified. Add a short note if it helps explain the decision.',
  },
  complete: {
    title: 'Complete this refund?',
    verb: 'Complete refund',
    note: 'Completing a live refund calls the payment provider. Simulated refunds record a simulated provider reference only.',
  },
};

export function RefundsPage() {
  const { role } = useAuth();
  const toast = useToast();
  const [status, setStatus] = useState<RefundStatus | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [dialog, setDialog] = useState<{ refund: Refund; action: Action } | null>(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refunds = useAsyncData(
    () =>
      api.get<Refund[]>('/admin/refunds', {
        page,
        limit: 20,
        status: status === 'ALL' ? undefined : status,
      }),
    [page, status, refreshKey],
  );

  const rows = refunds.data?.data ?? [];
  const meta = refunds.data?.meta as unknown as PageMeta | undefined;
  const canAct = canManageFinance(role);

  const submit = async () => {
    if (!dialog) return;
    setBusy(true);
    setError(null);
    try {
      await api.patch(`/admin/refunds/${dialog.refund.id}`, {
        action: dialog.action,
        note: note.trim() || undefined,
      });
      toast.push(
        dialog.action === 'approve'
          ? 'Refund approved. Complete it to return the money.'
          : dialog.action === 'reject'
            ? 'Refund rejected and the customer notified.'
            : 'Refund completed.',
        'success',
      );
      setDialog(null);
      setNote('');
      setRefreshKey((value) => value + 1);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Finance"
        title="Refunds"
        description="Refund decisions are separated from completion. Every step is audited and the customer is notified."
        actions={
          <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={refunds.loading}>
            Refresh
          </Button>
        }
      />

      <Card className="table-card">
        <Tabs
          tabs={TABS}
          active={status}
          onChange={(value) => {
            setStatus(value);
            setPage(1);
          }}
        />

        {refunds.error ? (
          <ErrorPanel message={errorMessage(refunds.error)} onRetry={refunds.reload} />
        ) : refunds.loading && !refunds.data ? (
          <Spinner label="Loading refunds…" />
        ) : rows.length === 0 ? (
          <EmptyState title="No refunds in this queue" description="Refund requests raised from transactions appear here for review." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Amount &amp; reason</th>
                  <th>Payment</th>
                  <th>Requested by</th>
                  <th>Status</th>
                  <th>Provider reference</th>
                  <th>Created</th>
                  {canAct ? <th aria-label="Actions" /> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((refund) => (
                  <tr key={refund.id}>
                    <td>
                      <div className="cell-stack">
                        <strong>{formatMoney(refund.amountPesewas)}</strong>
                        <span>{refund.reason}</span>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <span className="ref">{refund.transaction?.reference ?? refund.transactionId}</span>
                        <SimulatedBadge simulated={Boolean(refund.transaction?.isSimulated)} />
                        {refund.transaction?.message ? (
                          <span className="cell-muted">{refund.transaction.message.reference}</span>
                        ) : null}
                      </div>
                    </td>
                    <td>{refund.requestedBy?.fullName ?? 'System'}</td>
                    <td>
                      <StatusBadge status={refund.status} />
                    </td>
                    <td className="cell-muted">{refund.providerReference ?? '—'}</td>
                    <td className="cell-muted">{formatDateTime(refund.createdAt)}</td>
                    {canAct ? (
                      <td>
                        <div className="row row-end" style={{ gap: 6 }}>
                          {refund.status === 'REQUESTED' ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              icon={<Check size={14} />}
                              onClick={() => {
                                setDialog({ refund, action: 'approve' });
                                setNote('');
                                setError(null);
                              }}
                            >
                              Approve
                            </Button>
                          ) : null}
                          {['REQUESTED', 'APPROVED'].includes(refund.status) ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              icon={<X size={14} />}
                              onClick={() => {
                                setDialog({ refund, action: 'reject' });
                                setNote('');
                                setError(null);
                              }}
                            >
                              Reject
                            </Button>
                          ) : null}
                          {['APPROVED', 'PROCESSING'].includes(refund.status) ? (
                            <Button
                              size="sm"
                              onClick={() => {
                                setDialog({ refund, action: 'complete' });
                                setNote('');
                                setError(null);
                              }}
                            >
                              Complete
                            </Button>
                          ) : null}
                          {['COMPLETED', 'REJECTED', 'FAILED'].includes(refund.status) ? (
                            <span className="cell-muted">—</span>
                          ) : null}
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta ? <Pagination meta={meta} onChange={setPage} busy={refunds.loading} /> : null}
      </Card>

      <Modal
        open={Boolean(dialog)}
        onClose={() => setDialog(null)}
        title={dialog ? COPY[dialog.action].title : ''}
        subtitle={dialog ? `${formatMoney(dialog.refund.amountPesewas)} · ${dialog.refund.transaction?.reference ?? ''}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialog(null)} disabled={busy}>
              Cancel
            </Button>
            <Button
              variant={dialog?.action === 'reject' ? 'danger' : 'primary'}
              onClick={() => void submit()}
              loading={busy}
            >
              {dialog ? COPY[dialog.action].verb : 'Confirm'}
            </Button>
          </>
        }
      >
        <div className="form-stack">
          <p className="small muted">{dialog ? COPY[dialog.action].note : ''}</p>
          {dialog?.refund.transaction?.isSimulated ? (
            <div className="notice notice-warn">
              <SimulatedBadge simulated />
              <span>Simulated payment — no real money will move.</span>
            </div>
          ) : null}
          <Field label={dialog?.action === 'reject' ? 'Note (optional)' : 'Note (optional)'}>
            <TextArea rows={3} value={note} onChange={(event) => setNote(event.target.value)} placeholder="Internal audit note." />
          </Field>
          {error ? <div className="form-error">{error}</div> : null}
        </div>
      </Modal>
    </div>
  );
}
