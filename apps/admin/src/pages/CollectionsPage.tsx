import { useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmModal,
  EmptyState,
  ErrorPanel,
  Field,
  Modal,
  PageHeader,
  Spinner,
  TextArea,
  TextInput,
} from '../components/ui';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { api, errorMessage } from '../lib/api';
import { useAsyncData } from '../lib/hooks';
import { canWriteContent } from '../lib/permissions';
import type { Collection } from '../lib/types';

type FormState = {
  slug: string;
  name: string;
  tagline: string;
  description: string;
  colorHex: string;
  accentHex: string;
  sortOrder: string;
  isActive: boolean;
};

const BLANK: FormState = {
  slug: '',
  name: '',
  tagline: '',
  description: '',
  colorHex: '#4B0C91',
  accentHex: '#F6B900',
  sortOrder: '0',
  isActive: true,
};

function toForm(collection: Collection): FormState {
  return {
    slug: collection.slug,
    name: collection.name,
    tagline: collection.tagline,
    description: collection.description,
    colorHex: collection.colorHex,
    accentHex: collection.accentHex,
    sortOrder: String(collection.sortOrder),
    isActive: collection.isActive,
  };
}

export function CollectionsPage() {
  const { role } = useAuth();
  const toast = useToast();
  const [refreshKey, setRefreshKey] = useState(0);
  const [editing, setEditing] = useState<Collection | null>(null);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState<FormState>(BLANK);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Collection | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const collections = useAsyncData(async () => (await api.get<Collection[]>('/admin/collections')).data, [refreshKey]);
  const writable = canWriteContent(role);

  const openCreate = () => {
    setForm(BLANK);
    setEditing(null);
    setCreating(true);
    setError(null);
  };

  const openEdit = (collection: Collection) => {
    setForm(toForm(collection));
    setEditing(collection);
    setCreating(true);
    setError(null);
  };

  const close = () => {
    setCreating(false);
    setEditing(null);
    setError(null);
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    const payload = {
      slug: form.slug.trim(),
      name: form.name.trim(),
      tagline: form.tagline.trim(),
      description: form.description.trim(),
      colorHex: form.colorHex,
      accentHex: form.accentHex,
      sortOrder: Number(form.sortOrder) || 0,
      isActive: form.isActive,
    };
    try {
      if (editing) {
        await api.patch(`/admin/collections/${editing.id}`, payload);
        toast.push('Collection updated.', 'success');
      } else {
        await api.post('/admin/collections', payload);
        toast.push('Collection created.', 'success');
      }
      close();
      setRefreshKey((value) => value + 1);
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    try {
      await api.delete(`/admin/collections/${deleting.id}`);
      toast.push('Collection deleted.', 'success');
      setDeleting(null);
      setRefreshKey((value) => value + 1);
    } catch (caught) {
      toast.push(errorMessage(caught), 'error');
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div>
      <PageHeader
        eyebrow="Content"
        title="Collections"
        description="The five themed worlds customers browse. Colours and copy here shape the mobile library."
        actions={
          <div className="row">
            <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={collections.loading}>
              Refresh
            </Button>
            {writable ? (
              <Button icon={<Plus size={16} />} onClick={openCreate}>
                New collection
              </Button>
            ) : null}
          </div>
        }
      />

      {collections.error ? (
        <ErrorPanel message={errorMessage(collections.error)} onRetry={collections.reload} />
      ) : collections.loading && !collections.data ? (
        <Spinner label="Loading collections…" />
      ) : collections.data?.length ? (
        <div className="collection-grid">
          {collections.data.map((collection) => (
            <Card className="collection-card" key={collection.id}>
              <div
                className="collection-band"
                style={{ background: `linear-gradient(120deg, ${collection.colorHex}, ${collection.accentHex})` }}
              >
                <span>{collection.name}</span>
                <span className="collection-slug">{collection.slug}</span>
              </div>
              <div className="collection-body">
                <div className="row" style={{ justifyContent: 'space-between', gap: 10 }}>
                  <Badge tone={collection.isActive ? 'success' : 'neutral'} dot>
                    {collection.isActive ? 'Active' : 'Hidden'}
                  </Badge>
                  <span className="cell-muted">Order {collection.sortOrder}</span>
                </div>
                <p className="collection-tagline">{collection.tagline}</p>
                <p className="collection-description">{collection.description}</p>
                <div className="collection-foot">
                  <span>
                    <strong>{collection.templateCount}</strong> templates
                  </span>
                  {writable ? (
                    <div className="row" style={{ gap: 6 }}>
                      <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => openEdit(collection)}>
                        Edit
                      </Button>
                      <Button size="sm" variant="ghost" icon={<Trash size={14} />} onClick={() => setDeleting(collection)}>
                        Delete
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState title="No collections yet" description="Create the first collection to start the template library." />
        </Card>
      )}

      <Modal
        open={creating}
        onClose={close}
        title={editing ? `Edit ${editing.name}` : 'New collection'}
        subtitle="Slugs are used by the mobile app, so keep them stable once published."
        footer={
          <>
            <Button variant="ghost" onClick={close} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void submit()} loading={busy}>
              {editing ? 'Save changes' : 'Create collection'}
            </Button>
          </>
        }
      >
        <div className="form-stack">
          <div className="form-grid">
            <Field label="Name">
              <TextInput value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Gold" />
            </Field>
            <Field label="Slug" hint="Lowercase letters, numbers and hyphens.">
              <TextInput value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="gold" />
            </Field>
          </div>
          <Field label="Tagline">
            <TextInput value={form.tagline} onChange={(event) => setForm({ ...form, tagline: event.target.value })} placeholder="Milestones worth remembering." />
          </Field>
          <Field label="Description">
            <TextArea rows={3} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </Field>
          <div className="form-grid">
            <Field label="Primary colour">
              <div className="colour-row">
                <input type="color" value={form.colorHex} onChange={(event) => setForm({ ...form, colorHex: event.target.value })} aria-label="Primary colour" />
                <TextInput value={form.colorHex} onChange={(event) => setForm({ ...form, colorHex: event.target.value })} />
              </div>
            </Field>
            <Field label="Accent colour">
              <div className="colour-row">
                <input type="color" value={form.accentHex} onChange={(event) => setForm({ ...form, accentHex: event.target.value })} aria-label="Accent colour" />
                <TextInput value={form.accentHex} onChange={(event) => setForm({ ...form, accentHex: event.target.value })} />
              </div>
            </Field>
          </div>
          <div className="form-grid">
            <Field label="Sort order">
              <TextInput
                type="number"
                min={0}
                max={999}
                value={form.sortOrder}
                onChange={(event) => setForm({ ...form, sortOrder: event.target.value })}
              />
            </Field>
            <label className="check-row">
              <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
              <span>Visible in the app</span>
            </label>
          </div>
          {error ? <div className="form-error">{error}</div> : null}
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => void remove()}
        title="Delete this collection?"
        message={
          <>
            <strong>{deleting?.name}</strong> will be removed permanently. Collections with templates cannot be deleted — deactivate
            them instead.
          </>
        }
        confirmLabel="Delete collection"
        danger
        busy={deleteBusy}
      />
    </div>
  );
}
