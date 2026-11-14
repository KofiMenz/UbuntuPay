import { useEffect, useRef, useState } from 'react';
import { LifeBuoy, RefreshCw, SendHorizonal, UserPlus } from 'lucide-react';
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
  Spinner,
  StatusBadge,
  Tabs,
  TextArea,
} from '../components/ui';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { api, errorMessage } from '../lib/api';
import { formatDateTime, formatRelative } from '../lib/format';
import { useAsyncData, useDebouncedValue } from '../lib/hooks';
import type { PageMeta, Ticket, TicketPriority, TicketStatus } from '../lib/types';

const TABS: Array<{ value: TicketStatus | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
];

const PRIORITIES: TicketPriority[] = ['LOW', 'NORMAL', 'HIGH', 'URGENT'];

export function SupportPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [status, setStatus] = useState<TicketStatus | 'ALL'>('OPEN');
  const [priority, setPriority] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const threadEnd = useRef<HTMLDivElement>(null);

  const tickets = useAsyncData(
    () =>
      api.get<Ticket[]>('/admin/support/tickets', {
        page,
        limit: 20,
        status: status === 'ALL' ? undefined : status,
        priority: priority || undefined,
        search: search || undefined,
      }),
    [page, status, priority, search, refreshKey],
  );

  const thread = useAsyncData(
    () => (selectedId ? api.get<Ticket>(`/admin/support/tickets/${selectedId}`).then((result) => result.data) : Promise.resolve(null)),
    [selectedId, refreshKey],
  );

  const rows = tickets.data?.data ?? [];
  const meta = tickets.data?.meta as unknown as PageMeta | undefined;

  useEffect(() => {
    if (!selectedId && rows.length > 0) setSelectedId(rows[0].id);
    if (selectedId && !tickets.loading && rows.length > 0 && !rows.some((ticket) => ticket.id === selectedId)) {
      setSelectedId(rows[0].id);
    }
  }, [rows, selectedId, tickets.loading]);

  useEffect(() => {
    threadEnd.current?.scrollIntoView({ block: 'end' });
  }, [thread.data?.messages?.length]);

  const reloadAll = () => setRefreshKey((value) => value + 1);

  const patchTicket = async (payload: { status?: TicketStatus; priority?: TicketPriority; assignedToId?: string | null }) => {
    if (!selectedId) return;
    setUpdating(true);
    setActionError(null);
    try {
      await api.patch(`/admin/support/tickets/${selectedId}`, payload);
      toast.push('Ticket updated.', 'success');
      reloadAll();
    } catch (caught) {
      setActionError(errorMessage(caught));
    } finally {
      setUpdating(false);
    }
  };

  const sendReply = async () => {
    if (!selectedId || reply.trim().length === 0) return;
    setSending(true);
    setActionError(null);
    try {
      await api.post(`/admin/support/tickets/${selectedId}/messages`, { body: reply.trim() });
      setReply('');
      toast.push('Reply sent. The customer has been notified.', 'success');
      reloadAll();
    } catch (caught) {
      setActionError(errorMessage(caught));
    } finally {
      setSending(false);
    }
  };

  const current = thread.data;

  return (
    <div>
      <PageHeader
        eyebrow="Customers"
        title="Support inbox"
        description="Reply to customers, triage priority and keep every ticket moving. Replies notify the customer immediately."
        actions={
          <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={reloadAll} loading={tickets.loading || thread.loading}>
            Refresh
          </Button>
        }
      />

      <div className="support-layout">
        <Card className="support-list">
          <div className="support-list-head">
            <SearchInput
              value={searchInput}
              onChange={(value) => {
                setSearchInput(value);
                setPage(1);
              }}
              placeholder="Search subject, reference or customer"
            />
            <Select
              value={priority}
              onChange={(event) => {
                setPriority(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by priority"
            >
              <option value="">All priorities</option>
              {PRIORITIES.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </Select>
            <Tabs
              tabs={TABS}
              active={status}
              onChange={(value) => {
                setStatus(value);
                setPage(1);
              }}
            />
          </div>

          {tickets.error ? (
            <ErrorPanel message={errorMessage(tickets.error)} onRetry={tickets.reload} />
          ) : tickets.loading && !tickets.data ? (
            <Spinner label="Loading tickets…" />
          ) : rows.length === 0 ? (
            <EmptyState
              icon={<LifeBuoy size={22} />}
              title="No tickets in this queue"
              description="Customers can raise a ticket from the mobile app support screen."
            />
          ) : (
            <div className="ticket-list">
              {rows.map((ticket) => (
                <button
                  key={ticket.id}
                  type="button"
                  className={`ticket-row ${selectedId === ticket.id ? 'ticket-row-active' : ''}`}
                  onClick={() => setSelectedId(ticket.id)}
                >
                  <div className="ticket-row-top">
                    <strong>{ticket.subject}</strong>
                    <span className="cell-muted">{formatRelative(ticket.updatedAt)}</span>
                  </div>
                  <div className="ticket-row-meta">
                    <span>{ticket.user?.fullName ?? 'Customer'}</span>
                    <span className="ref">{ticket.reference}</span>
                  </div>
                  <div className="ticket-row-badges">
                    <StatusBadge status={ticket.status} />
                    <Badge tone={ticket.priority === 'URGENT' ? 'danger' : ticket.priority === 'HIGH' ? 'warning' : 'neutral'}>
                      {ticket.priority}
                    </Badge>
                    {ticket.messageCount ? <span className="cell-muted">{ticket.messageCount} messages</span> : null}
                  </div>
                  {ticket.messages?.[0] ? <p className="ticket-preview">{ticket.messages[0].body}</p> : null}
                </button>
              ))}
            </div>
          )}

          {meta ? <Pagination meta={meta} onChange={setPage} busy={tickets.loading} /> : null}
        </Card>

        <Card className="support-thread">
          {!selectedId ? (
            <EmptyState title="Choose a ticket" description="Select a conversation on the left to read and reply." />
          ) : thread.error ? (
            <ErrorPanel message={errorMessage(thread.error)} onRetry={thread.reload} />
          ) : thread.loading && !current ? (
            <Spinner label="Opening conversation…" />
          ) : !current ? (
            <EmptyState title="Ticket unavailable" />
          ) : (
            <>
              <div className="thread-head">
                <div>
                  <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
                    <h2>{current.subject}</h2>
                    <StatusBadge status={current.status} />
                    <Badge tone={current.priority === 'URGENT' ? 'danger' : current.priority === 'HIGH' ? 'warning' : 'neutral'}>
                      {current.priority}
                    </Badge>
                  </div>
                  <p>
                    <span className="ref">{current.reference}</span> · {current.category} ·{' '}
                    {current.user ? `${current.user.fullName} (${current.user.email})` : 'Customer'}
                  </p>
                </div>
                <div className="thread-controls">
                  <Select
                    value={current.status}
                    onChange={(event) => void patchTicket({ status: event.target.value as TicketStatus })}
                    disabled={updating}
                    aria-label="Ticket status"
                  >
                    {(['OPEN', 'PENDING', 'RESOLVED', 'CLOSED'] as TicketStatus[]).map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </Select>
                  <Select
                    value={current.priority}
                    onChange={(event) => void patchTicket({ priority: event.target.value as TicketPriority })}
                    disabled={updating}
                    aria-label="Ticket priority"
                  >
                    {PRIORITIES.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </Select>
                  {current.assignedTo?.id === user?.id ? (
                    <Button size="sm" variant="ghost" onClick={() => void patchTicket({ assignedToId: null })} disabled={updating}>
                      Unassign me
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      icon={<UserPlus size={14} />}
                      onClick={() => void patchTicket({ assignedToId: user?.id })}
                      disabled={updating || !user}
                    >
                      Assign to me
                    </Button>
                  )}
                </div>
              </div>

              <div className="thread-meta">
                <span>Opened {formatDateTime(current.createdAt)}</span>
                <span>Updated {formatRelative(current.updatedAt)}</span>
                <span>{current.assignedTo ? `Assigned to ${current.assignedTo.fullName}` : 'Unassigned'}</span>
              </div>

              <div className="thread-messages">
                {(current.messages ?? []).map((message) => (
                  <div
                    key={message.id}
                    className={`thread-bubble ${message.authorRole === 'SUPPORT' ? 'thread-bubble-support' : 'thread-bubble-user'}`}
                  >
                    <div className="thread-bubble-meta">
                      <strong>{message.authorRole === 'SUPPORT' ? message.authorId === user?.id ? 'You' : 'Support' : message.authorRole === 'SYSTEM' ? 'System' : 'Customer'}</strong>
                      <span>{formatDateTime(message.createdAt)}</span>
                    </div>
                    <p>{message.body}</p>
                  </div>
                ))}
              </div>

              <div className="thread-compose">
                <TextArea
                  rows={3}
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                  placeholder="Write a clear, kind reply…"
                  onKeyDown={(event) => {
                    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') void sendReply();
                  }}
                />
                <div className="thread-compose-foot">
                  <span className="small muted">Ctrl/⌘ + Enter to send</span>
                  <Button
                    icon={<SendHorizonal size={15} />}
                    loading={sending}
                    disabled={reply.trim().length === 0}
                    onClick={() => void sendReply()}
                  >
                    Send reply
                  </Button>
                </div>
                {actionError ? <div className="form-error">{actionError}</div> : null}
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
