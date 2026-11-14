import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { ImagePlus, Pencil, Plus, RefreshCw, Trash, UploadCloud, X } from 'lucide-react';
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
  Pagination,
  SearchInput,
  Select,
  Spinner,
  TextArea,
  TextInput,
} from '../components/ui';
import { useAuth } from '../auth/AuthProvider';
import { useToast } from '../components/ToastProvider';
import { api, errorMessage } from '../lib/api';
import { fileUrl } from '../lib/format';
import { useAsyncData, useDebouncedValue } from '../lib/hooks';
import { canWriteContent } from '../lib/permissions';
import type { Collection, PageMeta, Template } from '../lib/types';

type FormState = {
  collectionSlug: string;
  slug: string;
  title: string;
  subtitle: string;
  category: string;
  body: string;
  coverImageUrl: string;
  isPremium: boolean;
  isFeatured: boolean;
  isActive: boolean;
};

const BLANK: FormState = {
  collectionSlug: '',
  slug: '',
  title: '',
  subtitle: '',
  category: '',
  body: '',
  coverImageUrl: '',
  isPremium: false,
  isFeatured: false,
  isActive: true,
};

function toForm(template: Template): FormState {
  return {
    collectionSlug: template.collection?.slug ?? template.collectionSlug ?? '',
    slug: template.slug,
    title: template.title,
    subtitle: template.subtitle,
    category: template.category,
    body: template.body,
    coverImageUrl: template.coverImageUrl ?? '',
    isPremium: template.isPremium,
    isFeatured: template.isFeatured,
    isActive: template.isActive,
  };
}

export function TemplatesPage() {
  const { role } = useAuth();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const [collectionSlug, setCollectionSlug] = useState('');
  const [active, setActive] = useState('');
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<Template | null>(null);
  const [form, setForm] = useState<FormState>(BLANK);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Template | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const collections = useAsyncData(async () => (await api.get<Collection[]>('/admin/collections')).data, [refreshKey]);
  const templates = useAsyncData(
    () =>
      api.get<Template[]>('/admin/templates', {
        page,
        limit: 24,
        collection: collectionSlug || undefined,
        search: search || undefined,
        active: active || undefined,
      }),
    [page, collectionSlug, search, active, refreshKey],
  );

  const rows = templates.data?.data ?? [];
  const meta = templates.data?.meta as unknown as PageMeta | undefined;
  const writable = canWriteContent(role);

  const openCreate = () => {
    setForm({ ...BLANK, collectionSlug: collections.data?.[0]?.slug ?? '' });
    setEditing(null);
    setEditorOpen(true);
    setError(null);
  };

  const openEdit = (template: Template) => {
    setForm(toForm(template));
    setEditing(template);
    setEditorOpen(true);
    setError(null);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditing(null);
    setError(null);
  };

  const pickCover = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const uploaded = await api.upload(file);
      setForm((current) => ({ ...current, coverImageUrl: uploaded.url }));
      toast.push('Cover uploaded.', 'success');
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    setBusy(true);
    setError(null);
    const payload = {
      collectionSlug: form.collectionSlug,
      slug: form.slug.trim(),
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      category: form.category.trim(),
      body: form.body.trim(),
      coverImageUrl: form.coverImageUrl.trim() || null,
      isPremium: form.isPremium,
      isFeatured: form.isFeatured,
      isActive: form.isActive,
    };
    try {
      if (editing) {
        await api.patch(`/admin/templates/${editing.id}`, payload);
        toast.push('Template updated.', 'success');
      } else {
        await api.post('/admin/templates', payload);
        toast.push('Template created.', 'success');
      }
      closeEditor();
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
      await api.delete(`/admin/templates/${deleting.id}`);
      toast.push('Template deleted.', 'success');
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
        title="Template library"
        description="Professionally written messages customers can preview, personalise and send with a gift."
        actions={
          <div className="row">
            <Button variant="secondary" icon={<RefreshCw size={15} />} onClick={() => setRefreshKey((value) => value + 1)} loading={templates.loading}>
              Refresh
            </Button>
            {writable ? (
              <Button icon={<Plus size={16} />} onClick={openCreate}>
                New template
              </Button>
            ) : null}
          </div>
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
            placeholder="Search title, subtitle or category"
          />
          <Select
            value={collectionSlug}
            onChange={(event) => {
              setCollectionSlug(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by collection"
          >
            <option value="">All collections</option>
            {(collections.data ?? []).map((collection) => (
              <option key={collection.id} value={collection.slug}>
                {collection.name}
              </option>
            ))}
          </Select>
          <Select
            value={active}
            onChange={(event) => {
              setActive(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by visibility"
          >
            <option value="">Active and hidden</option>
            <option value="true">Active only</option>
            <option value="false">Hidden only</option>
          </Select>
        </div>

        {templates.error ? (
          <ErrorPanel message={errorMessage(templates.error)} onRetry={templates.reload} />
        ) : templates.loading && !templates.data ? (
          <Spinner label="Loading templates…" />
        ) : rows.length === 0 ? (
          <EmptyState title="No templates match" description="Adjust the filters or create the first template for this collection." />
        ) : (
          <div className="template-grid">
            {rows.map((template) => {
              const primary = template.collection?.colorHex ?? '#4B0C91';
              const accent = template.collection?.accentHex ?? '#F6B900';
              return (
                <article className="template-card" key={template.id}>
                  <div
                    className="template-cover"
                    style={template.coverImageUrl ? undefined : { background: `linear-gradient(135deg, ${primary}, ${accent})` }}
                  >
                    {template.coverImageUrl ? (
                      <img src={fileUrl(template.coverImageUrl)} alt="" loading="lazy" />
                    ) : (
                      <span>{template.category}</span>
                    )}
                    <div className="template-flags">
                      {template.isFeatured ? <Badge tone="gold">Featured</Badge> : null}
                      {template.isPremium ? <Badge tone="info">Premium</Badge> : null}
                      {!template.isActive ? <Badge tone="neutral">Hidden</Badge> : null}
                    </div>
                  </div>
                  <div className="template-body">
                    <span className="eyebrow">{template.collection?.name ?? 'Collection'}</span>
                    <h3>{template.title}</h3>
                    <p>{template.subtitle}</p>
                    <div className="template-foot">
                      <span className="ref">{template.slug}</span>
                      {writable ? (
                        <div className="row" style={{ gap: 4 }}>
                          <Button size="sm" variant="ghost" icon={<Pencil size={14} />} onClick={() => openEdit(template)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="ghost" icon={<Trash size={14} />} onClick={() => setDeleting(template)}>
                            Delete
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {meta ? <Pagination meta={meta} onChange={setPage} busy={templates.loading} /> : null}
      </Card>

      <Modal
        open={editorOpen}
        onClose={closeEditor}
        title={editing ? `Edit ${editing.title}` : 'New template'}
        subtitle="Personalisation tokens like [Recipient’s name] are filled in at send time."
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={closeEditor} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={() => void submit()} loading={busy}>
              {editing ? 'Save changes' : 'Create template'}
            </Button>
          </>
        }
      >
        <div className="form-stack">
          <div className="form-grid">
            <Field label="Collection">
              <Select value={form.collectionSlug} onChange={(event) => setForm({ ...form, collectionSlug: event.target.value })}>
                <option value="">Choose a collection</option>
                {(collections.data ?? []).map((collection) => (
                  <option key={collection.id} value={collection.slug}>
                    {collection.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Category">
              <TextInput value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} placeholder="Birthday" />
            </Field>
          </div>
          <div className="form-grid">
            <Field label="Title">
              <TextInput value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder="For a golden year" />
            </Field>
            <Field label="Slug" hint="Lowercase letters, numbers and hyphens.">
              <TextInput value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} placeholder="for-a-golden-year" />
            </Field>
          </div>
          <Field label="Subtitle">
            <TextInput value={form.subtitle} onChange={(event) => setForm({ ...form, subtitle: event.target.value })} />
          </Field>
          <Field label="Message body" hint="Use [Recipient’s name] or {sender} to personalise the message.">
            <TextArea rows={7} value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} />
          </Field>

          <Field label="Cover image" hint="JPG, PNG, WebP or GIF up to 8 MB. Optional.">
            <div className="cover-upload">
              <div className="cover-preview">
                {form.coverImageUrl ? (
                  <img src={fileUrl(form.coverImageUrl)} alt="Template cover preview" />
                ) : (
                  <span>
                    <ImagePlus size={22} /> No cover
                  </span>
                )}
              </div>
              <div className="cover-actions">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  icon={<UploadCloud size={15} />}
                  loading={uploading}
                  onClick={() => fileRef.current?.click()}
                >
                  Upload cover
                </Button>
                {form.coverImageUrl ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={<X size={14} />}
                    onClick={() => setForm({ ...form, coverImageUrl: '' })}
                  >
                    Remove
                  </Button>
                ) : null}
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(event) => void pickCover(event)} />
              </div>
            </div>
          </Field>

          <div className="check-row-group">
            <label className="check-row">
              <input type="checkbox" checked={form.isActive} onChange={(event) => setForm({ ...form, isActive: event.target.checked })} />
              <span>Visible in the app</span>
            </label>
            <label className="check-row">
              <input type="checkbox" checked={form.isFeatured} onChange={(event) => setForm({ ...form, isFeatured: event.target.checked })} />
              <span>Feature on the home screen</span>
            </label>
            <label className="check-row">
              <input type="checkbox" checked={form.isPremium} onChange={(event) => setForm({ ...form, isPremium: event.target.checked })} />
              <span>Premium template</span>
            </label>
          </div>

          {error ? <div className="form-error">{error}</div> : null}
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => void remove()}
        title="Delete this template?"
        message={
          <>
            <strong>{deleting?.title}</strong> will be removed from the library. Messages already sent keep their own copy.
          </>
        }
        confirmLabel="Delete template"
        danger
        busy={deleteBusy}
      />
    </div>
  );
}
