import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import api from '../services/api';

type Row = Record<string, any>;
export type CrudField = {
  key: string;
  label: string;
  type?: 'text' | 'email' | 'number' | 'time' | 'select' | 'checkbox';
  required?: boolean;
  source?: string;
  optionLabel?: (row: Row) => string;
  min?: number;
};

export type CrudColumn = { label: string; value: (row: Row) => string | number | null | undefined };

export function CrudPage({ title, description, resource, fields, columns }: {
  title: string; description: string; resource: string; fields: CrudField[]; columns: CrudColumn[];
}) {
  const [rows, setRows] = useState<Row[]>([]);
  const [lookups, setLookups] = useState<Record<string, Row[]>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<Row | null>(null);
  const [form, setForm] = useState<Row>({});

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [items, ...lookupResponses] = await Promise.all([
        api.list(resource),
        ...[...new Set(fields.map(field => field.source).filter(Boolean) as string[])].map(source => api.list(source)),
      ]);
      setRows(items.data.data ?? []);
      const sources = [...new Set(fields.map(field => field.source).filter(Boolean) as string[])];
      setLookups(Object.fromEntries(sources.map((source, index) => [source, lookupResponses[index].data.data ?? []])));
    } catch (err: any) {
      setError(err.response?.data?.message ?? `Unable to load ${title.toLowerCase()}.`);
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, [resource]);
  const filteredRows = useMemo(() => rows.filter(row => JSON.stringify(row).toLowerCase().includes(search.toLowerCase())), [rows, search]);
  const beginCreate = () => { setEditing({}); setForm({}); setError(''); setNotice(''); };
  const beginEdit = (row: Row) => { setEditing(row); setForm(row); setError(''); setNotice(''); };
  const close = () => setEditing(null);

  async function submit(event: FormEvent) {
    event.preventDefault(); setError(''); setNotice('');
    for (const field of fields) {
      if (field.required && (form[field.key] === undefined || form[field.key] === '')) return setError(`${field.label} is required.`);
      if (field.type === 'number' && form[field.key] !== undefined && Number(form[field.key]) < (field.min ?? 0)) return setError(`${field.label} must be at least ${field.min ?? 0}.`);
    }
    const payload = Object.fromEntries(fields.map(field => [field.key, field.type === 'checkbox' ? Boolean(form[field.key]) : field.type === 'number' || field.type === 'select' ? Number(form[field.key]) : form[field.key]?.trim?.() ?? form[field.key]]));
    setSaving(true);
    try {
      if (editing?.id) await api.update(resource, editing.id, payload); else await api.create(resource, payload);
      setNotice(`${title.slice(0, -1)} ${editing?.id ? 'updated' : 'created'} successfully.`);
      close(); await load();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'The changes could not be saved.');
    } finally { setSaving(false); }
  }

  async function remove(row: Row) {
    if (!window.confirm(`Delete this ${title.slice(0, -1).toLowerCase()}? This cannot be undone.`)) return;
    setError(''); setNotice('');
    try { await api.remove(resource, row.id); setNotice(`${title.slice(0, -1)} deleted successfully.`); await load(); }
    catch (err: any) { setError(err.response?.data?.message ?? 'This record cannot be deleted because it is still in use.'); }
  }

  return <section className="space-y-6">
    <header className="flex flex-col gap-4 rounded-xl border border-[#2a2e37] bg-[#16181d] p-5 sm:flex-row sm:items-center sm:justify-between">
      <div><h2 className="text-xl font-bold text-white">{title}</h2><p className="text-sm text-gray-400">{description}</p></div>
      <button onClick={beginCreate} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"><Plus size={17} /> Add {title.slice(0, -1)}</button>
    </header>
    {error && <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">{error}</p>}
    {notice && <p className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-300">{notice}</p>}
    <div className="rounded-xl border border-[#2a2e37] bg-[#16181d]">
      <div className="border-b border-[#2a2e37] p-4"><label className="relative block max-w-md"><Search className="absolute left-3 top-2.5 text-gray-500" size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder={`Search ${title.toLowerCase()}`} className="w-full rounded-lg border border-[#343944] bg-[#0f1115] py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500" /></label></div>
      {loading ? <div className="grid place-items-center p-12"><Loader2 className="animate-spin text-blue-400" /></div> : <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="bg-[#1e2128] text-gray-400"><tr>{columns.map(column => <th key={column.label} className="px-5 py-3 font-medium">{column.label}</th>)}<th className="px-5 py-3 text-right font-medium">Actions</th></tr></thead><tbody className="divide-y divide-[#2a2e37]">{filteredRows.map(row => <tr key={row.id} className="hover:bg-white/[0.02]">{columns.map(column => <td key={column.label} className="px-5 py-4 text-gray-200">{column.value(row) ?? '—'}</td>)}<td className="space-x-3 whitespace-nowrap px-5 py-4 text-right"><button aria-label="Edit" onClick={() => beginEdit(row)} className="text-blue-400 hover:text-blue-300"><Pencil size={17} /></button><button aria-label="Delete" onClick={() => void remove(row)} className="text-red-400 hover:text-red-300"><Trash2 size={17} /></button></td></tr>)}{filteredRows.length === 0 && <tr><td colSpan={columns.length + 1} className="px-5 py-10 text-center text-gray-500">No {title.toLowerCase()} found.</td></tr>}</tbody></table></div>}
    </div>
    {editing && <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"><form onSubmit={submit} className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#343944] bg-[#16181d] p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><h3 className="text-lg font-bold">{editing.id ? `Edit ${title.slice(0, -1)}` : `Add ${title.slice(0, -1)}`}</h3><button type="button" onClick={close} aria-label="Close"><X /></button></div><div className="grid gap-4 sm:grid-cols-2">{fields.map(field => <label key={field.key} className={`block text-sm text-gray-300 ${field.type === 'checkbox' ? 'flex items-center gap-2 flex-row-reverse justify-end' : ''}`}>{field.label}{field.required && <span className="text-red-400"> *</span>}{field.type === 'select' ? <select required={field.required} value={form[field.key] ?? ''} onChange={e => setForm({ ...form, [field.key]: e.target.value })} className="mt-1 w-full rounded-lg border border-[#343944] bg-[#0f1115] p-2.5 outline-none focus:border-blue-500"><option value="">Select {field.label}</option>{(lookups[field.source!] ?? []).map(option => <option key={option.id} value={option.id}>{field.optionLabel?.(option) ?? option.name}</option>)}</select> : field.type === 'checkbox' ? <input type="checkbox" checked={Boolean(form[field.key])} onChange={e => setForm({ ...form, [field.key]: e.target.checked })} className="h-4 w-4 rounded border-[#343944] bg-[#0f1115] text-blue-600 focus:ring-blue-500" /> : <input required={field.required} min={field.min} type={field.type ?? 'text'} value={form[field.key] ?? ''} onChange={e => setForm({ ...form, [field.key]: e.target.value })} className="mt-1 w-full rounded-lg border border-[#343944] bg-[#0f1115] p-2.5 outline-none focus:border-blue-500" />}</label>)}</div><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={close} className="rounded-lg px-4 py-2 text-sm text-gray-300">Cancel</button><button disabled={saving} className="inline-flex min-w-24 justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold disabled:opacity-60">{saving ? <Loader2 className="animate-spin" size={18} /> : 'Save'}</button></div></form></div>}
  </section>;
}
