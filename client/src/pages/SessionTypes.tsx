import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Pencil, Trash2, X, BookOpen, Layers, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

type ScheduleProfile = { id: number; name: string };

type SessionType = {
  id: number;
  name: string;
  code: string;
  durationMinutes: number;
  description?: string;
  profileId?: number;
  isActive: boolean;
  profile?: ScheduleProfile;
};

export default function SessionTypes() {
  const [sessionTypes, setSessionTypes] = useState<SessionType[]>([]);
  const [profiles, setProfiles] = useState<ScheduleProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<SessionType | null>(null);

  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formDurationMinutes, setFormDurationMinutes] = useState<number>(60);
  const [formDescription, setFormDescription] = useState('');
  const [formProfileId, setFormProfileId] = useState<number | ''>('');
  const [formIsActive, setFormIsActive] = useState(true);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [stRes, prRes] = await Promise.all([
        api.list('session-types'),
        api.list('schedule-profiles'),
      ]);
      setSessionTypes(stRes.data.data ?? []);
      setProfiles(prRes.data.data ?? []);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to load session types.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const openAdd = () => {
    setEditing(null);
    setFormName('');
    setFormCode('');
    setFormDurationMinutes(60);
    setFormDescription('');
    setFormProfileId('');
    setFormIsActive(true);
    setShowModal(true);
  };

  const openEdit = (st: SessionType) => {
    setEditing(st);
    setFormName(st.name);
    setFormCode(st.code);
    setFormDurationMinutes(st.durationMinutes);
    setFormDescription(st.description ?? '');
    setFormProfileId(st.profileId ?? '');
    setFormIsActive(st.isActive);
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditing(null); };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: formName,
        code: formCode,
        durationMinutes: Number(formDurationMinutes),
        description: formDescription || undefined,
        profileId: formProfileId ? Number(formProfileId) : undefined,
        isActive: formIsActive,
      };

      if (editing) {
        await api.update('session-types', editing.id, payload);
        setNotice('Session type updated successfully.');
      } else {
        await api.create('session-types', payload);
        setNotice('Session type created successfully.');
      }
      closeModal();
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (st: SessionType) => {
    if (!window.confirm(`Delete session type "${st.name}"?`)) return;
    try {
      await api.delete('session-types', st.id);
      setNotice('Session type deleted.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BookOpen className="text-purple-400 w-6 h-6" />
            Session Types
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Configure academic session classifications (Lecture, Practical, Tutorial) and their required durations.
          </p>
        </div>
        <button
          id="btn-add-session-type"
          onClick={openAdd}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} /> Add Session Type
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-500/15 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
          <AlertTriangle size={15} /> {error}
          <button className="ml-auto" onClick={() => setError('')}><X size={14} /></button>
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-lg text-sm">
          <CheckCircle2 size={15} /> {notice}
        </div>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 py-12 justify-center">
          <Loader2 className="animate-spin" size={20} /> Loading session types...
        </div>
      ) : sessionTypes.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <BookOpen size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No session types configured yet. Click "Add Session Type" to create one.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {sessionTypes.map(st => (
            <div key={st.id} className="bg-[#16181d] border border-[#2a2e37] rounded-xl p-5 space-y-3 hover:border-[#3a3f4d] transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded">{st.code}</span>
                    <h3 className="text-base font-semibold text-white">{st.name}</h3>
                  </div>
                  {st.description && <p className="text-xs text-gray-400 mt-1">{st.description}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    id={`btn-edit-st-${st.id}`}
                    onClick={() => openEdit(st)}
                    className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-blue-400 transition-colors"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    id={`btn-delete-st-${st.id}`}
                    onClick={() => handleDelete(st)}
                    className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-red-400 transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="bg-[#0f1115] p-3 rounded-lg border border-[#2a2e37] flex items-center justify-between text-xs">
                <span className="text-gray-500">Duration:</span>
                <span className="font-mono text-purple-300 font-semibold">{st.durationMinutes} mins</span>
              </div>

              {st.profile && (
                <div className="text-xs text-gray-400 flex items-center gap-1">
                  <Layers size={12} className="text-blue-400" />
                  Linked to {st.profile.name}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#16181d] border border-[#2a2e37] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2e37]">
              <h2 className="text-lg font-semibold text-white">
                {editing ? `Edit — ${editing.name}` : 'Add Session Type'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-white"><X size={18} /></button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Name <span className="text-red-400">*</span></label>
                  <input
                    id="st-name"
                    required
                    value={formName}
                    onChange={e => setFormName(e.target.value)}
                    placeholder="e.g. Practical"
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Code <span className="text-red-400">*</span></label>
                  <input
                    id="st-code"
                    required
                    value={formCode}
                    onChange={e => setFormCode(e.target.value)}
                    placeholder="e.g. PRAC"
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white uppercase placeholder-gray-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Duration (Minutes) <span className="text-red-400">*</span></label>
                <input
                  id="st-durationMinutes"
                  type="number"
                  min="1" max="1440"
                  required
                  value={formDurationMinutes}
                  onChange={e => setFormDurationMinutes(Number(e.target.value))}
                  placeholder="60 or 120"
                  className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Linked Schedule Profile (Optional)</label>
                <select
                  id="st-profileId"
                  value={formProfileId}
                  onChange={e => setFormProfileId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">Global / All Profiles</option>
                  {profiles.map(pr => (
                    <option key={pr.id} value={pr.id}>{pr.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Description</label>
                <input
                  id="st-description"
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder="e.g. Hands-on laboratory session"
                  className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormIsActive(v => !v)}
                  className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${formIsActive ? 'bg-blue-600' : 'bg-gray-600'}`}
                >
                  <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform mt-0.5 ${formIsActive ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </button>
                <span className="text-xs text-gray-300">Active Session Type</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2a2e37]">
                <button type="button" onClick={closeModal} className="text-xs text-gray-400 hover:text-white">Cancel</button>
                <button
                  id="btn-save-st"
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors"
                >
                  {saving && <Loader2 size={13} className="animate-spin" />}
                  {editing ? 'Save Session Type' : 'Create Session Type'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
