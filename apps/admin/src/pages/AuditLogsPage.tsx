import { useState } from 'react';
import { RefreshCw, ScrollText } from 'lucide-react';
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
import { formatDateTime } from '../lib/format';
import { useAsyncData, useDebouncedValue } from '../lib/hooks';
import type { AuditLog, PageMeta } from '../lib/types';

const ENTITY_TYPES = ['User', 'Collection', 'Template', 'SupportTicket', 'Refund', 'Message', 'PlatformSetting', 'Report'];

export function AuditLogsPage() {
  const [actionInput, setActionInput] = useState('');
  const action = useDebouncedValue(actionInput);
  const [entityType, setEntityType] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const logs = useAsyncData(
    () =>
      api.get<AuditLog[]>('/admin/audit-logs', {
        page,
        limit: 25,
        action: action || undefined,
        entityType: entityType || undefined,
      }),
    [page, action, entityType, refreshKey],
  );

  const rows = logs.data?.data ?? [];
  const meta = logs.data?.meta as unknown as PageMeta | undefined;

  return (
    <div>
      <PageHeader
        eyebrow="Insights"
        title="Audit logs"
        description="Every sensitive action is recorded with the staff member, IP address and a metadata snapshot."
        actions={
          <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={logs.loading}>
            Refresh
          </Button>
        }
      />

      <Card className="table-card">
        <div className="filter-row">
          <SearchInput
            value={actionInput}
            onChange={(value) => {
              setActionInput(value);
              setPage(1);
            }}
            placeholder="Filter by action, e.g. refund.complete"
          />
          <Select
            value={entityType}
            onChange={(event) => {
              setEntityType(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by entity type"
          >
            <option value="">All entity types</option>
            {ENTITY_TYPES.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </div>

        {logs.error ? (
          <ErrorPanel message={errorMessage(logs.error)} onRetry={logs.reload} />
        ) : logs.loading && !logs.data ? (
          <Spinner label="Reading audit trail…" />
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<ScrollText size={22} />}
            title="No audit entries match"
            description="Try a different action or entity type. Sensitive staff actions appear here immediately."
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table audit-table">
              <thead>
                <tr>
                  <th>When</th>
                  <th>Staff member</th>
                  <th>Action</th>
                  <th>Entity</th>
                  <th>Metadata</th>
                  <th>IP</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((log) => (
                  <tr key={log.id}>
                    <td className="cell-muted">{formatDateTime(log.createdAt)}</td>
                    <td>
                      {log.actor ? (
                        <div className="user-cell">
                          <Avatar name={log.actor.fullName} size="sm" />
                          <div className="cell-stack">
                            <strong>{log.actor.fullName}</strong>
                            <span>{log.actor.email}</span>
                          </div>
                        </div>
                      ) : (
                        <span className="cell-muted">System</span>
                      )}
                    </td>
                    <td>
                      <Badge tone="info">{log.action}</Badge>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <span>{log.entityType}</span>
                        <span className="ref">{log.entityId ?? '—'}</span>
                      </div>
                    </td>
                    <td>
                      {log.metadata ? (
                        <details className="metadata-details">
                          <summary>View</summary>
                          <pre>{JSON.stringify(log.metadata, null, 2)}</pre>
                        </details>
                      ) : (
                        <span className="cell-muted">—</span>
                      )}
                    </td>
                    <td className="cell-muted">{log.ipAddress ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {meta ? <Pagination meta={meta} onChange={setPage} busy={logs.loading} /> : null}
      </Card>
    </div>
  );
}
