import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, RefreshCw, ShieldCheck, UserX } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  ErrorPanel,
  Field,
  PageHeader,
  Select,
  SimulatedBadge,
  Spinner,
  StatusBadge,
} from '../components/ui';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { api, errorMessage } from '../lib/api';
import { formatDate, formatDateTime, formatMoney } from '../lib/format';
import { useAsyncData } from '../lib/hooks';
import { ROLE_LABELS, canChangeRoles, canWriteContent } from '../lib/permissions';
import type { Role, UserDetail } from '../lib/types';

export function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user: actor, role } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [refreshKey, setRefreshKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [nextRole, setNextRole] = useState<Role | ''>('');

  const detail = useAsyncData(async () => (await api.get<UserDetail>(`/admin/users/${id}`)).data, [id, refreshKey]);
  const target = detail.data;
  const isSelf = target?.id === actor?.id;
  const canEdit = canWriteContent(role);

  const patch = async (payload: { status?: 'ACTIVE' | 'SUSPENDED'; role?: Role }) => {
    if (!target) return;
    setBusy(true);
    setError(null);
    try {
      await api.patch(`/admin/users/${target.id}`, payload);
      toast.push('Account updated.', 'success');
      setSuspendOpen(false);
      setNextRole('');
      setRefreshKey((value) => value + 1);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  if (detail.loading && !target) {
    return (
      <Card>
        <Spinner label="Loading customer profile…" />
      </Card>
    );
  }

  if (detail.error || !target) {
    return (
      <div>
        <PageHeader eyebrow="Customers" title="Customer profile" actions={<Button variant="secondary" onClick={() => navigate('/users')}>Back to users</Button>} />
        <ErrorPanel message={detail.error ? errorMessage(detail.error) : 'This user could not be loaded.'} onRetry={detail.reload} />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        eyebrow="Customer profile"
        title={target.fullName}
        description={`Joined ${formatDate(target.createdAt)} · ${target.email}`}
        actions={
          <div className="row">
            <Link to="/users" className="btn btn-secondary btn-md">
              <ArrowLeft size={15} /> All users
            </Link>
            <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={detail.loading}>
              Refresh
            </Button>
          </div>
        }
      />

      <div className="detail-grid">
        <Card className="profile-card">
          <div className="profile-head">
            <Avatar name={target.fullName} size="lg" />
            <div>
              <h2>{target.fullName}</h2>
              <p>{target.email}</p>
              <div className="row" style={{ marginTop: 8, gap: 6 }}>
                <Badge tone={target.role === 'USER' ? 'neutral' : 'info'}>{ROLE_LABELS[target.role]}</Badge>
                <Badge tone={target.status === 'ACTIVE' ? 'success' : 'danger'} dot>
                  {target.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                </Badge>
                {target.verified ? (
                  <Badge tone="info">
                    <ShieldCheck size={12} /> Verified
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>
          <dl className="metadata">
            <div>
              <dt>Phone</dt>
              <dd>{target.phone ?? '—'}</dd>
            </div>
            <div>
              <dt>Last sign-in</dt>
              <dd>{formatDateTime(target.lastLoginAt)}</dd>
            </div>
            <div>
              <dt>Messages</dt>
              <dd>{target.messageCount ?? 0}</dd>
            </div>
            <div>
              <dt>Payments</dt>
              <dd>{target.transactionCount ?? 0}</dd>
            </div>
            <div>
              <dt>Recipients</dt>
              <dd>{target.recipients ?? 0}</dd>
            </div>
            <div>
              <dt>Support tickets</dt>
              <dd>{target.tickets ?? 0}</dd>
            </div>
          </dl>
        </Card>

        <Card className="controls-card">
          <h2>Access controls</h2>
          <p className="small muted">Changes are audited. A suspended user is signed out of all devices.</p>
          {canEdit ? (
            <div className="form-stack" style={{ marginTop: 14 }}>
              <Field label="Account status">
                <div className="row" style={{ gap: 8 }}>
                  <Badge tone={target.status === 'ACTIVE' ? 'success' : 'danger'} dot>
                    {target.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                  </Badge>
                  {target.status === 'ACTIVE' ? (
                    <Button
                      size="sm"
                      variant="danger"
                      icon={<UserX size={14} />}
                      disabled={isSelf}
                      onClick={() => setSuspendOpen(true)}
                    >
                      Suspend user
                    </Button>
                  ) : (
                    <Button size="sm" variant="secondary" icon={<ShieldCheck size={14} />} disabled={isSelf || busy} onClick={() => void patch({ status: 'ACTIVE' })}>
                      Reactivate
                    </Button>
                  )}
                </div>
              </Field>
              {canChangeRoles(role) ? (
                <Field label="Role" hint={isSelf ? 'You cannot change your own role.' : 'Role changes take effect on the next token refresh.'}>
                  <div className="row" style={{ gap: 8 }}>
                    <Select
                      value={nextRole || target.role}
                      disabled={isSelf}
                      onChange={(event) => setNextRole(event.target.value as Role)}
                      aria-label="Account role"
                    >
                      {(Object.keys(ROLE_LABELS) as Role[]).map((value) => (
                        <option key={value} value={value}>
                          {ROLE_LABELS[value]}
                        </option>
                      ))}
                    </Select>
                    <Button
                      size="sm"
                      disabled={isSelf || !nextRole || nextRole === target.role}
                      loading={busy}
                      onClick={() => nextRole && void patch({ role: nextRole })}
                    >
                      Save role
                    </Button>
                  </div>
                </Field>
              ) : (
                <p className="small muted">Only a super admin can change roles.</p>
              )}
              {isSelf ? <p className="small muted">This is your own account.</p> : null}
              {error ? <div className="form-error">{error}</div> : null}
            </div>
          ) : (
            <p className="small muted" style={{ marginTop: 12 }}>
              Your role has read-only access to customer accounts.
            </p>
          )}
        </Card>
      </div>

      <div className="dashboard-grid">
        <Card className="table-card">
          <div className="table-head">
            <div>
              <h2>Recent messages</h2>
              <p>Latest gift messages created by this customer</p>
            </div>
          </div>
          {target.recentMessages?.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {target.recentMessages.map((message) => (
                    <tr key={message.id}>
                      <td>
                        <span className="ref">{message.reference}</span>
                      </td>
                      <td>{message.subject}</td>
                      <td>
                        <StatusBadge status={message.status} />
                      </td>
                      <td className="cell-muted">{formatDateTime(message.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No messages yet" description="Messages this customer creates will appear here." />
          )}
        </Card>

        <Card className="table-card">
          <div className="table-head">
            <div>
              <h2>Recent payments</h2>
              <p>Latest checkout attempts</p>
            </div>
          </div>
          {target.recentTransactions?.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Charged</th>
                    <th>Status</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {target.recentTransactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td>
                        <div className="cell-stack">
                          <span className="ref">{transaction.reference}</span>
                          <SimulatedBadge simulated={transaction.isSimulated} />
                        </div>
                      </td>
                      <td>{formatMoney(transaction.totalChargedPesewas)}</td>
                      <td>
                        <StatusBadge status={transaction.status} />
                      </td>
                      <td className="cell-muted">{formatDateTime(transaction.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No payments yet" description="Checkout attempts will appear here." />
          )}
        </Card>
      </div>

      <ConfirmModal
        open={suspendOpen}
        onClose={() => setSuspendOpen(false)}
        onConfirm={() => void patch({ status: 'SUSPENDED' })}
        title="Suspend this account?"
        message={
          <>
            <strong>{target.fullName}</strong> will be signed out and cannot use UbuntuPay until reactivated.
          </>
        }
        confirmLabel="Suspend account"
        danger
        busy={busy}
      />
    </div>
  );
}
