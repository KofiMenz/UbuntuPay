import { useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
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
  TextArea,
  TextInput,
} from '../components/ui';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { api, errorMessage } from '../lib/api';
import { formatDateTime, formatMoney, networkLabel, toPesewas } from '../lib/format';
import { useAsyncData, useDebouncedValue } from '../lib/hooks';
import { canManageFinance } from '../lib/permissions';
import type { PageMeta, Transaction, TransactionStatus } from '../lib/types';

const STATUSES: TransactionStatus[] = ['INITIALIZED', 'PENDING', 'SUCCESS', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'];

function RefundDialog({
  transaction,
  onClose,
  onDone,
}: {
  transaction: Transaction | null;
  onClose: () => void;
  onDone: () => void;
}) {
  const toast = useToast();
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = Boolean(transaction);
  const maxAmount = transaction ? transaction.totalChargedPesewas / 100 : 0;

  const submit = async () => {
    if (!transaction) return;
    const pesewas = toPesewas(amount);
    if (!Number.isFinite(pesewas) || pesewas <= 0) {
      setError('Enter the refund amount in cedis.');
      return;
    }
    if (pesewas > transaction.totalChargedPesewas) {
      setError(`This payment can be refunded up to ${formatMoney(transaction.totalChargedPesewas)}.`);
      return;
    }
    if (reason.trim().length < 3) {
      setError('Write a short reason for the refund.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await api.post(`/admin/transactions/${transaction.id}/refund`, {
        amountPesewas: pesewas,
        reason: reason.trim(),
      });
      toast.push('Refund requested. It is waiting for a finance decision.', 'success');
      setAmount('');
      setReason('');
      onDone();
      onClose();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request a refund"
      subtitle={transaction ? `${transaction.reference} · ${formatMoney(transaction.totalChargedPesewas)} charged` : undefined}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} loading={busy} icon={<RotateCcw size={15} />}>
            Request refund
          </Button>
        </>
      }
    >
      <div className="form-stack">
        {transaction?.isSimulated ? (
          <div className="notice notice-warn">
            <SimulatedBadge simulated />
            <span>This is a simulated payment. Completing the refund will not move real money.</span>
          </div>
        ) : null}
        <Field label="Amount (GHS)" hint={`Maximum ${formatMoney(transaction?.totalChargedPesewas)} for this payment.`}>
          <TextInput
            inputMode="decimal"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder={maxAmount ? maxAmount.toFixed(2) : '0.00'}
            autoFocus
          />
        </Field>
        <Field label="Reason" hint="Recorded in the audit trail and shared with the customer in the review note.">
          <TextArea
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder="Explain why this payment is being refunded."
          />
        </Field>
        {error ? <div className="form-error">{error}</div> : null}
        <p className="small muted">
          A refund request does not release money. Finance must approve and complete it before the transaction is updated.
        </p>
      </div>
    </Modal>
  );
}

export function TransactionsPage() {
  const { role } = useAuth();
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const [status, setStatus] = useState<'' | TransactionStatus>('');
  const [network, setNetwork] = useState('');
  const [mode, setMode] = useState<'' | 'false' | 'true'>('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [refunding, setRefunding] = useState<Transaction | null>(null);

  const transactions = useAsyncData(
    () =>
      api.get<Transaction[]>('/admin/transactions', {
        page,
        limit: 20,
        status: status || undefined,
        network: network || undefined,
        simulated: mode === '' ? undefined : mode,
        search: search || undefined,
      }),
    [page, status, network, mode, search, refreshKey],
  );

  const rows = transactions.data?.data ?? [];
  const meta = transactions.data?.meta as unknown as PageMeta | undefined;

  return (
    <div>
      <PageHeader
        eyebrow="Operations"
        title="Transactions"
        description="Gross value, platform commission, processing fees and the amount released to recipients for every payment."
        actions={
          <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={transactions.loading}>
            Refresh
          </Button>
        }
      />

      <Card className="table-card">
        <div className="filter-row">
          <SearchInput
            value={searchInput}
            onChange={(value) => {
              setSearchInput(value);
              setPage(1);
            }}
            placeholder="Search reference, customer or message"
          />
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as '' | TransactionStatus);
              setPage(1);
            }}
            aria-label="Transaction status"
          >
            <option value="">All statuses</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {value.replace(/_/g, ' ')}
              </option>
            ))}
          </Select>
          <Select
            value={network}
            onChange={(event) => {
              setNetwork(event.target.value);
              setPage(1);
            }}
            aria-label="Mobile money network"
          >
            <option value="">All networks</option>
            <option value="MTN">MTN MoMo</option>
            <option value="TELECEL">Telecel Cash</option>
            <option value="AT">AT Money</option>
          </Select>
          <Select
            value={mode}
            onChange={(event) => {
              setMode(event.target.value as '' | 'false' | 'true');
              setPage(1);
            }}
            aria-label="Payment mode"
          >
            <option value="">All modes</option>
            <option value="false">Real only</option>
            <option value="true">Simulated only</option>
          </Select>
        </div>

        {transactions.error ? (
          <ErrorPanel message={errorMessage(transactions.error)} onRetry={transactions.reload} />
        ) : transactions.loading && !transactions.data ? (
          <Spinner label="Loading transactions…" />
        ) : rows.length === 0 ? (
          <EmptyState title="No transactions match" description="Adjust the filters or search for a different reference." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Customer</th>
                  <th>Breakdown</th>
                  <th>Net</th>
                  <th>Status</th>
                  <th>Created</th>
                  {canManageFinance(role) ? <th aria-label="Actions" /> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>
                      <div className="cell-stack">
                        <span className="ref">{transaction.reference}</span>
                        <span>{networkLabel(transaction.network)}</span>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <strong>{transaction.user?.fullName ?? 'Customer'}</strong>
                        <span>{transaction.user?.email ?? transaction.email ?? '—'}</span>
                        {transaction.message ? (
                          <span className="cell-muted">{transaction.message.subject}</span>
                        ) : null}
                      </div>
                    </td>
                    <td>
                      <div className="money-breakdown">
                        <span>
                          Gift <strong>{formatMoney(transaction.giftAmountPesewas)}</strong>
                        </span>
                        <span>
                          Commission <strong>{formatMoney(transaction.commissionPesewas)}</strong>
                        </span>
                        <span>
                          Processing <strong>{formatMoney(transaction.processingFeePesewas)}</strong>
                        </span>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <strong>{formatMoney(transaction.netAmountPesewas)}</strong>
                        <SimulatedBadge simulated={transaction.isSimulated} />
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <StatusBadge status={transaction.status} />
                        {transaction.failureReason ? <span className="cell-danger">{transaction.failureReason}</span> : null}
                      </div>
                    </td>
                    <td className="cell-muted">{formatDateTime(transaction.createdAt)}</td>
                    {canManageFinance(role) ? (
                      <td>
                        {transaction.status === 'SUCCESS' ? (
                          <Button size="sm" variant="secondary" icon={<RotateCcw size={14} />} onClick={() => setRefunding(transaction)}>
                            Refund
                          </Button>
                        ) : (
                          <span className="cell-muted">—</span>
                        )}
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta ? <Pagination meta={meta} onChange={setPage} busy={transactions.loading} /> : null}
      </Card>

      <RefundDialog
        transaction={refunding}
        onClose={() => setRefunding(null)}
        onDone={() => setRefreshKey((value) => value + 1)}
      />
    </div>
  );
}
