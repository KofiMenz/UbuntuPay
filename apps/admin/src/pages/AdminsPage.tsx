import { useState } from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, Pencil, Plus, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ErrorPanel,
  Field,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Spinner,
  TextInput,
} from '../components/ui';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { api, errorMessage } from '../lib/api';
import { formatDate } from '../lib/format';
import { useAsyncData } from '../lib/hooks';
import { ROLE_LABELS } from '../lib/permissions';
import type { PageMeta, Role, StaffRole, User } from '../lib/types';

const STAFF_ROLES: StaffRole[] = ['SUPPORT', 'FINANCE', 'ADMIN', 'SUPER_ADMIN'];

type CreateForm = { fullName: string; email: string; phone: string; password: string; role: StaffRole };
const BLANK_CREATE: CreateForm = { fullName: '', email: '', phone: '', password: '', role: 'SUPPORT' };

export function AdminsPage() {
  const { user: actor } = useAuth();
  const toast = useToast();
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>(BLANK_CREATE);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [editing, setEditing] = useState<User | null>(null);
  const [editRole, setEditRole] = useState<Role>('SUPPORT');
  const [editStatus, setEditStatus] = useState<'ACTIVE' | 'SUSPENDED'>('ACTIVE');
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const admins = useAsyncData(async () => api.get<User[]>('/admin/admins', { page, limit: 20 }), [page, refreshKey]);
  const rows = admins.data?.data ?? [];
  const meta = admins.data?.meta as unknown as PageMeta | undefined;

  const submitCreate = async () => {
    setCreating(true);
    setCreateError(null);
    try {
      await api.post('/admin/admins', createForm);
      toast.push('Staff account created. Share the temporary password securely.', 'success');
      setCreateOpen(false);
      setCreateForm(BLANK_CREATE);
      setRefreshKey((value) => value + 1);
    } catch (caught) {
      setCreateError(errorMessage(caught));
    } finally {
      setCreating(false);
    }
  };

  const openEdit = (admin: User) => {
    setEditing(admin);
    setEditRole(admin.role);
    setEditStatus(admin.status);
    setEditError(null);
  };

  const submitEdit = async () => {
    if (!editing) return;
    setSaving(true);
    setEditError(null);
    try {
      await api.patch(`/admin/admins/${editing.id}`, { role: editRole, status: editStatus });
      toast.push('Staff account updated.', 'success');
      setEditing(null);
      setRefreshKey((value) => value + 1);
    } catch (caught) {
      setEditError(errorMessage(caught));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Administration"
        title="Staff & roles"
        description="Invite staff and shape what each role can do. Only super admins can reach this screen."
        actions={
          <div className="row">
            <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={admins.loading}>
              Refresh
            </Button>
            <Button icon={<Plus size={16} />} onClick={() => setCreateOpen(true)}>
              New staff member
            </Button>
          </div>
        }
      />

      <div className="stat-grid stat-grid-compact">
        <Card className="mini-stat">
          <span>Support</span>
          <strong>Read, reply, tickets</strong>
        </Card>
        <Card className="mini-stat">
          <span>Finance</span>
          <strong>Payments, refunds, reports</strong>
        </Card>
        <Card className="mini-stat">
          <span>Admin</span>
          <strong>Operations &amp; content writes</strong>
        </Card>
        <Card className="mini-stat">
          <span>Super admin</span>
          <strong>Roles, settings, full access</strong>
        </Card>
      </div>

      <Card className="table-card">
        {admins.error ? (
          <ErrorPanel message={errorMessage(admins.error)} onRetry={admins.reload} />
        ) : admins.loading && !admins.data ? (
          <Spinner label="Loading staff accounts…" />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Staff member</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {rows.map((admin) => {
                  const isSelf = admin.id === actor?.id;
                  return (
                    <tr key={admin.id}>
                      <td>
                        <div className="user-cell">
                          <Avatar name={admin.fullName} size="sm" />
                          <div className="cell-stack">
                            <strong>{admin.fullName}</strong>
                            <span>{admin.email}</span>
                          </div>
                        </div>
                      </td>
                      <td className="cell-muted">{admin.phone ?? '—'}</td>
                      <td>
                        <Badge tone={admin.role === 'SUPER_ADMIN' ? 'gold' : 'info'}>{ROLE_LABELS[admin.role]}</Badge>
                      </td>
                      <td>
                        <Badge tone={admin.status === 'ACTIVE' ? 'success' : 'danger'} dot>
                          {admin.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                        </Badge>
                      </td>
                      <td className="cell-muted">{formatDate(admin.createdAt)}</td>
                      <td>
                        {isSelf ? (
                          <span className="cell-muted">You</span>
                        ) : (
                          <Button size="sm" variant="secondary" icon={<Pencil size={14} />} onClick={() => openEdit(admin)}>
                            Manage
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {meta ? <Pagination meta={meta} onChange={setPage} busy={admins.loading} /> : null}
      </Card>

      <p className="small muted" style={{ marginTop: 12 }}>
        To remove an admin's access entirely, use <Link to="/users">Users</Link> and switch their role to Customer.
      </p>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add a staff member"
        subtitle="They can sign in to this dashboard immediately with the password you set."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCreateOpen(false)} disabled={creating}>
              Cancel
            </Button>
            <Button onClick={() => void submitCreate()} loading={creating} icon={<ShieldCheck size={15} />}>
              Create account
            </Button>
          </>
        }
      >
        <div className="form-stack">
          <div className="form-grid">
            <Field label="Full name">
              <TextInput value={createForm.fullName} onChange={(event) => setCreateForm({ ...createForm, fullName: event.target.value })} />
            </Field>
            <Field label="Email">
              <TextInput type="email" value={createForm.email} onChange={(event) => setCreateForm({ ...createForm, email: event.target.value })} />
            </Field>
          </div>
          <div className="form-grid">
            <Field label="Phone" hint="Ghana mobile number, e.g. 024 123 4567.">
              <TextInput value={createForm.phone} onChange={(event) => setCreateForm({ ...createForm, phone: event.target.value })} />
            </Field>
            <Field label="Temporary password" hint="At least 8 characters with a letter and a number.">
              <TextInput type="password" value={createForm.password} onChange={(event) => setCreateForm({ ...createForm, password: event.target.value })} />
            </Field>
          </div>
          <Field label="Role">
            <Select value={createForm.role} onChange={(event) => setCreateForm({ ...createForm, role: event.target.value as StaffRole })}>
              {STAFF_ROLES.map((value) => (
                <option key={value} value={value}>
                  {ROLE_LABELS[value]}
                </option>
              ))}
            </Select>
          </Field>
          {createError ? <div className="form-error">{createError}</div> : null}
        </div>
      </Modal>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Manage ${editing.fullName}` : ''}
        subtitle="Changes are audited and take effect on the next token refresh."
        size="sm"
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={() => void submitEdit()} loading={saving} icon={<KeyRound size={15} />}>
              Save changes
            </Button>
          </>
        }
      >
        <div className="form-stack">
          <Field label="Role">
            <Select value={editRole} onChange={(event) => setEditRole(event.target.value as Role)}>
              {STAFF_ROLES.map((value) => (
                <option key={value} value={value}>
                  {ROLE_LABELS[value]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={editStatus} onChange={(event) => setEditStatus(event.target.value as 'ACTIVE' | 'SUSPENDED')}>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
            </Select>
          </Field>
          {editError ? <div className="form-error">{editError}</div> : null}
        </div>
      </Modal>
    </div>
  );
}
