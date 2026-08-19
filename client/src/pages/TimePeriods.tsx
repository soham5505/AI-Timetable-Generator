import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Pencil, Trash2, X, Clock, Layers, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

type ScheduleProfile = { id: number; name: string; startTime: string; endTime: string };

type SchedulePeriod = {
  id: number;
  profileId: number;
  name: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  orderIndex: number;
  isActive: boolean;
  profile?: ScheduleProfile;
};

export default function TimePeriods() {
  const [periods, setPeriods] = useState<SchedulePeriod[]>([]);
  const [profiles, setProfiles] = useState<ScheduleProfile[]>([]);
  const [selectedProfileId, setSelectedProfileId] = useState<number | ''>('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<SchedulePeriod | null>(null);

  const [formProfileId, setFormProfileId] = useState<number | ''>('');
  const [formName, setFormName] = useState('');
  const [formPeriodNumber, setFormPeriodNumber] = useState<number>(1);
  const [formOrderIndex, setFormOrderIndex] = useState<number>(1);
  const [formStartTime, setFormStartTime] = useState('09:15');
  const [formEndTime, setFormEndTime] = useState('10:15');
  const [formIsActive, setFormIsActive] = useState(true);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [pRes, prRes] = await Promise.all([
        api.list('schedule-periods'),
        api.list('schedule-profiles'),
      ]);
      setPeriods(pRes.data.data ?? []);
      setProfiles(prRes.data.data ?? []);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to load schedule periods.');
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
    const targetProfId = selectedProfileId || (profiles[0]?.id ?? '');
    setFormProfileId(targetProfId);
    setFormName('Period 1');
    setFormPeriodNumber(1);
    setFormOrderIndex(1);
    setFormStartTime('09:15');
    setFormEndTime('10:15');
    setFormIsActive(true);
    setShowModal(true);
  };

  const openEdit = (p: SchedulePeriod) => {
    setEditing(p);
    setFormProfileId(p.profileId);
    setFormName(p.name);
    setFormPeriodNumber(p.periodNumber);
    setFormOrderIndex(p.orderIndex);
    setFormStartTime(p.startTime);
    setFormEndTime(p.endTime);
    setFormIsActive(p.isActive);
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditing(null); };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!formProfileId) return;
    setSaving(true);
    setError('');
    try {
      const payload = {
        profileId: Number(formProfileId),
        name: formName,
        periodNumber: Number(formPeriodNumber),
        orderIndex: Number(formOrderIndex),
        startTime: formStartTime,
        endTime: formEndTime,
        isActive: formIsActive,
      };

      if (editing) {
        await api.update('schedule-periods', editing.id, payload);
        setNotice('Period updated successfully.');
      } else {
        await api.create('schedule-periods', payload);
        setNotice('Period created successfully.');
      }
      closeModal();
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Save failed. Verify period operating hours and non-overlapping times.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: SchedulePeriod) => {
    if (!window.confirm(`Delete period "${p.name}"?`)) return;
    try {
      await api.delete('schedule-periods', p.id);
      setNotice('Period deleted.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Delete failed.');
    }
  };

  const filteredPeriods = selectedProfileId
    ? periods.filter(p => p.profileId === Number(selectedProfileId))
    : periods;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Clock className="text-blue-400 w-6 h-6" />
            Time Periods
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Configure schedulable academic time slots for each schedule profile.
          </p>
        </div>
        <button
          id="btn-add-period"
          onClick={openAdd}
          disabled={profiles.length === 0}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} /> Add Time Period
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

      {/* Filter by Profile */}
      <div className="flex items-center gap-3 bg-[#16181d] p-4 rounded-xl border border-[#2a2e37]">
        <Layers size={16} className="text-gray-400" />
        <span className="text-xs font-medium text-gray-300">Filter by Schedule Profile:</span>
        <select
          value={selectedProfileId}
          onChange={e => setSelectedProfileId(e.target.value ? Number(e.target.value) : '')}
          className="bg-[#0f1115] border border-[#2a2e37] text-white text-xs rounded-lg px-3 py-1.5 focus:outline-none focus:border-blue-500"
        >
          <option value="">All Schedule Profiles</option>
          {profiles.map(p => (
            <option key={p.id} value={p.id}>{p.name} ({p.startTime}–{p.endTime})</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 py-12 justify-center">
          <Loader2 className="animate-spin" size={20} /> Loading time periods...
        </div>
      ) : filteredPeriods.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <Clock size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No time periods found. Click "Add Time Period" to create one.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#2a2e37] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#16181d]">
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Period Name</th>
                <th className="px-4 py-3">Period #</th>
                <th className="px-4 py-3">Schedule Profile</th>
                <th className="px-4 py-3">Timing (HH:MM)</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2e37]">
              {filteredPeriods.map(p => (
                <tr key={p.id} className="bg-[#0f1115] hover:bg-[#16181d] transition-colors">
                  <td className="px-4 py-3 font-mono text-gray-400">#{p.orderIndex}</td>
                  <td className="px-4 py-3 font-medium text-white">{p.name}</td>
                  <td className="px-4 py-3 text-gray-300">P{p.periodNumber}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1 bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded text-xs font-medium">
                      {p.profile?.name ?? `Profile #${p.profileId}`}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-gray-200">{p.startTime} – {p.endTime}</td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      p.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-gray-500/20 text-gray-400'
                    }`}>
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        id={`btn-edit-period-${p.id}`}
                        onClick={() => openEdit(p)}
                        className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-blue-400 transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        id={`btn-delete-period-${p.id}`}
                        onClick={() => handleDelete(p)}
                        className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#16181d] border border-[#2a2e37] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2e37]">
              <h2 className="text-lg font-semibold text-white">
                {editing ? `Edit — ${editing.name}` : 'Add Time Period'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-white"><X size={18} /></button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Schedule Profile <span className="text-red-400">*</span></label>
                <select
                  id="period-profileId"
                  required
                  value={formProfileId}
                  onChange={e => setFormProfileId(Number(e.target.value))}
                  className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="">Select Schedule Profile...</option>
                  {profiles.map(pr => (
                    <option key={pr.id} value={pr.id}>{pr.name} ({pr.startTime}–{pr.endTime})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Period Name <span className="text-red-400">*</span></label>
                <input
                  id="period-name"
                  required
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder="e.g. Period 1"
                  className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Period Number <span className="text-red-400">*</span></label>
                  <input
                    id="period-number"
                    type="number"
                    min="1" max="100"
                    required
                    value={formPeriodNumber}
                    onChange={e => setFormPeriodNumber(Number(e.target.value))}
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Order Index <span className="text-red-400">*</span></label>
                  <input
                    id="period-orderIndex"
                    type="number"
                    min="1" max="100"
                    required
                    value={formOrderIndex}
                    onChange={e => setFormOrderIndex(Number(e.target.value))}
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Start Time (24h) <span className="text-red-400">*</span></label>
                  <input
                    id="period-startTime"
                    required
                    pattern="^([01]\d|2[0-3]):[0-5]\d$"
                    value={formStartTime}
                    onChange={e => setFormStartTime(e.target.value)}
                    placeholder="09:15"
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">End Time (24h) <span className="text-red-400">*</span></label>
                  <input
                    id="period-endTime"
                    required
                    pattern="^([01]\d|2[0-3]):[0-5]\d$"
                    value={formEndTime}
                    onChange={e => setFormEndTime(e.target.value)}
                    placeholder="10:15"
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setFormIsActive(v => !v)}
                  className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${formIsActive ? 'bg-blue-600' : 'bg-gray-600'}`}
                >
                  <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform mt-0.5 ${formIsActive ? 'translate-x-4' : 'translate-x-0.5'}`} />
                </button>
                <span className="text-xs text-gray-300">Active Period</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2a2e37]">
                <button type="button" onClick={closeModal} className="text-xs text-gray-400 hover:text-white">Cancel</button>
                <button
                  id="btn-save-period"
                  type="submit"
                  disabled={saving || !formProfileId}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors"
                >
                  {saving && <Loader2 size={13} className="animate-spin" />}
                  {editing ? 'Save Period' : 'Create Period'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
