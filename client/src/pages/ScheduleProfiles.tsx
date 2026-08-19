import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Pencil, Trash2, X, Clock, Calendar, CheckSquare, Square, AlertTriangle, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

type SchedulePeriod = { id: number; name: string; periodNumber: number; startTime: string; endTime: string; orderIndex: number; isActive: boolean };
type ScheduleBreak = { id: number; name: string; type: 'LUNCH' | 'SHORT_BREAK' | 'OTHER'; startTime: string; endTime: string; orderIndex: number };
type SessionType = { id: number; name: string; code: string; durationMinutes: number };

type ScheduleProfile = {
  id: number;
  name: string;
  description?: string;
  workingDays: string[];
  startTime: string;
  endTime: string;
  isActive: boolean;
  periods?: SchedulePeriod[];
  breaks?: ScheduleBreak[];
  sessionTypes?: SessionType[];
  createdAt: string;
};

const ALL_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function ScheduleProfiles() {
  const [profiles, setProfiles] = useState<ScheduleProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ScheduleProfile | null>(null);

  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formWorkingDays, setFormWorkingDays] = useState<string[]>(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
  const [formStartTime, setFormStartTime] = useState('09:15');
  const [formEndTime, setFormEndTime] = useState('16:15');
  const [formIsActive, setFormIsActive] = useState(true);

  const loadProfiles = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.list('schedule-profiles');
      setProfiles(res.data.data ?? []);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to load schedule profiles.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProfiles(); }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const openAdd = () => {
    setEditing(null);
    setFormName('');
    setFormDescription('');
    setFormWorkingDays(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
    setFormStartTime('09:15');
    setFormEndTime('16:15');
    setFormIsActive(true);
    setShowModal(true);
  };

  const openEdit = (p: ScheduleProfile) => {
    setEditing(p);
    setFormName(p.name);
    setFormDescription(p.description ?? '');
    setFormWorkingDays(p.workingDays ?? []);
    setFormStartTime(p.startTime);
    setFormEndTime(p.endTime);
    setFormIsActive(p.isActive);
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditing(null); };

  const toggleDay = (day: string) => {
    setFormWorkingDays(prev =>
      prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]
    );
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = {
        name: formName,
        description: formDescription || undefined,
        workingDays: formWorkingDays,
        startTime: formStartTime,
        endTime: formEndTime,
        isActive: formIsActive,
      };

      if (editing) {
        await api.update('schedule-profiles', editing.id, payload);
        setNotice('Schedule profile updated successfully.');
      } else {
        await api.create('schedule-profiles', payload);
        setNotice('Schedule profile created successfully.');
      }
      closeModal();
      await loadProfiles();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: ScheduleProfile) => {
    if (!window.confirm(`Delete schedule profile "${p.name}"? This will delete linked periods and breaks.`)) return;
    try {
      await api.delete('schedule-profiles', p.id);
      setNotice('Schedule profile deleted.');
      await loadProfiles();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Delete failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Clock className="text-blue-400 w-6 h-6" />
            Schedule Profiles
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Configure academic timetable structures, active working days, and operating hours.
          </p>
        </div>
        <button
          id="btn-add-schedule-profile"
          onClick={openAdd}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} /> Add Schedule Profile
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
          <Loader2 className="animate-spin" size={20} /> Loading schedule profiles...
        </div>
      ) : profiles.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <Calendar size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No schedule profiles created yet. Click "Add Schedule Profile" to start.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {profiles.map(p => (
            <div key={p.id} className="bg-[#16181d] border border-[#2a2e37] rounded-xl p-5 space-y-4 hover:border-[#3a3f4d] transition-all">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-white">{p.name}</h3>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      p.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-gray-500/20 text-gray-400'
                    }`}>
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  {p.description && <p className="text-xs text-gray-400 mt-1">{p.description}</p>}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    id={`btn-edit-profile-${p.id}`}
                    onClick={() => openEdit(p)}
                    className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-blue-400 transition-colors"
                    title="Edit profile"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    id={`btn-delete-profile-${p.id}`}
                    onClick={() => handleDelete(p)}
                    className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-red-400 transition-colors"
                    title="Delete profile"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs bg-[#0f1115] p-3 rounded-lg border border-[#2a2e37]">
                <div>
                  <span className="text-gray-500">Operating Hours:</span>
                  <p className="font-mono text-gray-200 mt-0.5">{p.startTime} – {p.endTime}</p>
                </div>
                <div>
                  <span className="text-gray-500">Working Days:</span>
                  <p className="text-gray-200 mt-0.5 truncate">{p.workingDays.join(', ') || 'None'}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs text-gray-400 pt-1">
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-blue-400"></span>
                  {(p.periods?.length ?? 0)} Periods
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                  {(p.breaks?.length ?? 0)} Breaks
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#16181d] border border-[#2a2e37] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2e37]">
              <h2 className="text-lg font-semibold text-white">
                {editing ? `Edit — ${editing.name}` : 'Add Schedule Profile'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-white"><X size={18} /></button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Profile Name <span className="text-red-400">*</span></label>
                <input
                  id="profile-name"
                  required
                  value={formName}
                  onChange={e => setFormName(e.target.value)}
                  placeholder="e.g. Regular Engineering Schedule"
                  className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Description</label>
                <input
                  id="profile-desc"
                  value={formDescription}
                  onChange={e => setFormDescription(e.target.value)}
                  placeholder="e.g. Standard schedule for FE and Degree programs"
                  className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">Start Time (24h) <span className="text-red-400">*</span></label>
                  <input
                    id="profile-startTime"
                    required
                    pattern="^([01]\d|2[0-3]):[0-5]\d$"
                    value={formStartTime}
                    onChange={e => setFormStartTime(e.target.value)}
                    placeholder="09:15"
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white font-mono placeholder-gray-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">End Time (24h) <span className="text-red-400">*</span></label>
                  <input
                    id="profile-endTime"
                    required
                    pattern="^([01]\d|2[0-3]):[0-5]\d$"
                    value={formEndTime}
                    onChange={e => setFormEndTime(e.target.value)}
                    placeholder="16:15"
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white font-mono placeholder-gray-600 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-2">Active Working Days</label>
                <div className="grid grid-cols-2 gap-2 bg-[#0f1115] p-3 rounded-lg border border-[#2a2e37]">
                  {ALL_DAYS.map(day => {
                    const checked = formWorkingDays.includes(day);
                    return (
                      <label key={day} className="flex items-center gap-2 cursor-pointer text-xs text-gray-300 hover:text-white">
                        <button
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`transition-colors ${checked ? 'text-blue-400' : 'text-gray-600 hover:text-gray-400'}`}
                        >
                          {checked ? <CheckSquare size={15} /> : <Square size={15} />}
                        </button>
                        {day}
                      </label>
                    );
                  })}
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
                <span className="text-xs text-gray-300">Active Profile</span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2a2e37]">
                <button type="button" onClick={closeModal} className="text-xs text-gray-400 hover:text-white">Cancel</button>
                <button
                  id="btn-save-profile"
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors"
                >
                  {saving && <Loader2 size={13} className="animate-spin" />}
                  {editing ? 'Save Profile' : 'Create Profile'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
