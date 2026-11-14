import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, RefreshCw } from 'lucide-react';
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorPanel,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Spinner,
} from '../components/ui';
import { api, errorMessage } from '../lib/api';
import { formatDate } from '../lib/format';
import { useAsyncData, useDebouncedValue } from '../lib/hooks';
import { ROLE_LABELS } from '../lib/permissions';
import type { PageMeta, Role, User } from '../lib/types';

const ROLES: Role[] = ['USER', 'SUPPORT', 'FINANCE', 'ADMIN', 'SUPER_ADMIN'];

export function UsersPage() {
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const [status, setStatus] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const users = useAsyncData(
    () =>
      api.get<User[]>('/admin/users', {
        page,
        limit: 20,
        search: search || undefined,
        status: status || undefined,
        role: roleFilter || undefined,
      }),
    [page, search, status, roleFilter, refreshKey],
  );

  const rows = users.data?.data ?? [];
  const meta = users.data?.meta as unknown as PageMeta | undefined;

  return (
    <div>
      <PageHeader
        eyebrow="Customers"
        title="Users"
        description="Customer and staff accounts. Payment and message history is available from each profile."
        actions={
          <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={users.loading}>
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
            placeholder="Search name, email or phone"
          />
          <Select
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by role"
          >
            <option value="">All roles</option>
            {ROLES.map((value) => (
              <option key={value} value={value}>
                {ROLE_LABELS[value]}
              </option>
            ))}
          </Select>
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </Select>
        </div>

        {users.error ? (
          <ErrorPanel message={errorMessage(users.error)} onRetry={users.reload} />
        ) : users.loading && !users.data ? (
          <Spinner label="Loading users…" />
        ) : rows.length === 0 ? (
          <EmptyState title="No users match" description="Try a different search term or clear the filters." />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Activity</th>
                  <th>Joined</th>
                  <th aria-label="Open" />
                </tr>
              </thead>
              <tbody>
                {rows.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="user-cell">
                        <Avatar name={user.fullName} size="sm" />
                        <div className="cell-stack">
                          <strong>{user.fullName}</strong>
                          <span>{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td className="cell-muted">{user.phone ?? '—'}</td>
                    <td>
                      <Badge tone={user.role === 'USER' ? 'neutral' : 'info'}>{ROLE_LABELS[user.role]}</Badge>
                    </td>
                    <td>
                      <Badge tone={user.status === 'ACTIVE' ? 'success' : 'danger'} dot>
                        {user.status === 'ACTIVE' ? 'Active' : 'Suspended'}
                      </Badge>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <span>{user.messageCount ?? 0} messages</span>
                        <span className="cell-muted">{user.transactionCount ?? 0} payments</span>
                      </div>
                    </td>
                    <td className="cell-muted">{formatDate(user.createdAt)}</td>
                    <td>
                      <Link to={`/users/${user.id}`} className="icon-btn" aria-label={`Open ${user.fullName}`} title="Open profile">
                        <Eye size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta ? <Pagination meta={meta} onChange={setPage} busy={users.loading} /> : null}
      </Card>
    </div>
  );
}
