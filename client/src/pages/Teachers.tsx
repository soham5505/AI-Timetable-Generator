import { useEffect, useState, type FormEvent } from 'react';
import {
  Loader2, Plus, Pencil, Trash2, X, CheckSquare, Square,
  ChevronDown, ChevronUp, Users, BookOpen, Clock3, BarChart3, AlertTriangle, CheckCircle2, Info
} from 'lucide-react';
import api from '../services/api';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

type Department = { id: number; name: string; code: string };
type Subject = { id: number; name: string; code: string; departmentId: number; department?: Department };
type TimeSlot = { id: number; day: string; startTime: string; endTime: string };

type EligibilityRecord = {
  id: number;
  subjectId: number;
  subject: Subject;
};

type AvailabilityRule = {
  id: number;
  day: string;
  timeSlotId: number | null;
  isAvailable: boolean;
  isSoft: boolean;
  note?: string;
  timeSlot?: TimeSlot | null;
};

type WorkloadConfig = {
  id?: number;
  maxPeriodsPerWeek: number | null;
  maxPeriodsPerDay: number | null;
  maxConsecutivePeriods: number | null;
  notes?: string;
} | null;

type FacultyMember = {
  id: number;
  name: string;
  email: string;
  phone?: string;
  designation?: string;
  employeeId?: string;
  departmentId: number;
  isActive: boolean;
  createdAt: string;
  department?: Department;
  eligibilities?: EligibilityRecord[];
  workload?: WorkloadConfig;
};

type ActiveTab = 'profile' | 'eligibility' | 'workload';
type AvailabilityStatus = 'available' | 'hard' | 'soft';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function groupSubjectsByDepartment(subjects: Subject[], departments: Department[]) {
  const groups: Record<number, { dept: Department; subjects: Subject[] }> = {};
  for (const s of subjects) {
    if (!groups[s.departmentId]) {
      const dept = departments.find(d => d.id === s.departmentId) ?? { id: s.departmentId, name: 'Unknown', code: '?' };
      groups[s.departmentId] = { dept, subjects: [] };
    }
    groups[s.departmentId].subjects.push(s);
  }
  return Object.values(groups).sort((a, b) => a.dept.name.localeCompare(b.dept.name));
}

function getAvailabilityStatus(rules: AvailabilityRule[], day: string, slotId: number | null): AvailabilityStatus {
  const rule = rules.find(r => r.day === day && r.timeSlotId === slotId);
  if (!rule) return 'available';
  if (rule.isAvailable) return 'available';
  return rule.isSoft ? 'soft' : 'hard';
}

// Get unique sorted days from time slots
function uniqueDays(slots: TimeSlot[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const s of slots) {
    if (!seen.has(s.day)) { seen.add(s.day); result.push(s.day); }
  }
  return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// Sub-components
// ─────────────────────────────────────────────────────────────────────────────

function StatusBadge({ isActive }: { isActive: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
      isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-gray-500/20 text-gray-400'
    }`}>
      {isActive ? <CheckCircle2 size={10} /> : <X size={10} />}
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}

function AvailabilityCell({
  status,
  onClick,
}: {
  status: AvailabilityStatus;
  onClick: () => void;
}) {
  const styles = {
    available: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/30',
    hard: 'bg-red-500/20 border-red-500/40 text-red-400 hover:bg-red-500/30',
    soft: 'bg-amber-500/20 border-amber-500/40 text-amber-400 hover:bg-amber-500/30',
  };
  const labels = { available: '✓', hard: '✗', soft: '⚠' };
  const titles = { available: 'Available (click to change)', hard: 'Hard Unavailable (click to change)', soft: 'Soft Preference (click to change)' };

  return (
    <button
      onClick={onClick}
      title={titles[status]}
      className={`w-9 h-9 rounded-md border text-sm font-bold transition-all duration-150 ${styles[status]}`}
    >
      {labels[status]}
    </button>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────

export default function Faculty() {
  // Reference data
  const [departments, setDepartments] = useState<Department[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [timeSlots, setTimeSlots] = useState<TimeSlot[]>([]);

  // Faculty list
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Modal / editing
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<FacultyMember | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('profile');
  const [saving, setSaving] = useState(false);

  // Profile form state
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formDesignation, setFormDesignation] = useState('');
  const [formEmployeeId, setFormEmployeeId] = useState('');
  const [formDeptId, setFormDeptId] = useState<number | ''>('');
  const [formIsActive, setFormIsActive] = useState(true);

  // Eligibility form state
  const [eligibilitySubjectIds, setEligibilitySubjectIds] = useState<Set<number>>(new Set());
  const [eligibilityExpanded, setEligibilityExpanded] = useState<Set<number>>(new Set());

  // Workload form state
  const [wlMaxWeek, setWlMaxWeek] = useState<string>('');
  const [wlMaxDay, setWlMaxDay] = useState<string>('');
  const [wlMaxConsec, setWlMaxConsec] = useState<string>('');
  const [wlNotes, setWlNotes] = useState('');

  // Availability state (managed separately, per-faculty)
  const [availFacultyId, setAvailFacultyId] = useState<number | null>(null);
  const [availRules, setAvailRules] = useState<AvailabilityRule[]>([]);
  const [availLoading, setAvailLoading] = useState(false);
  const [availSaving, setAvailSaving] = useState(false);

  // ── Load all reference data + faculty list ──
  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [fRes, dRes, sRes, tRes] = await Promise.all([
        api.list('teachers'),
        api.list('departments'),
        api.list('subjects'),
        api.list('timeslots'),
      ]);
      setFaculty(fRes.data.data ?? []);
      setDepartments(dRes.data.data ?? []);
      setSubjects(sRes.data.data ?? []);
      setTimeSlots(tRes.data.data ?? []);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to load faculty data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  // ── Auto-clear notices ──
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  // ── Open add modal ──
  const openAdd = () => {
    setEditing(null);
    setFormName(''); setFormEmail(''); setFormPhone('');
    setFormDesignation(''); setFormEmployeeId('');
    setFormDeptId(''); setFormIsActive(true);
    setEligibilitySubjectIds(new Set());
    setEligibilityExpanded(new Set());
    setWlMaxWeek(''); setWlMaxDay(''); setWlMaxConsec(''); setWlNotes('');
    setActiveTab('profile');
    setShowModal(true);
  };

  // ── Open edit modal ──
  const openEdit = (f: FacultyMember) => {
    setEditing(f);
    setFormName(f.name);
    setFormEmail(f.email);
    setFormPhone(f.phone ?? '');
    setFormDesignation(f.designation ?? '');
    setFormEmployeeId(f.employeeId ?? '');
    setFormDeptId(f.departmentId);
    setFormIsActive(f.isActive);

    const eligible = new Set<number>((f.eligibilities ?? []).map(e => e.subjectId));
    setEligibilitySubjectIds(eligible);
    setEligibilityExpanded(new Set());

    const wl = f.workload;
    setWlMaxWeek(wl?.maxPeriodsPerWeek != null ? String(wl.maxPeriodsPerWeek) : '');
    setWlMaxDay(wl?.maxPeriodsPerDay != null ? String(wl.maxPeriodsPerDay) : '');
    setWlMaxConsec(wl?.maxConsecutivePeriods != null ? String(wl.maxConsecutivePeriods) : '');
    setWlNotes(wl?.notes ?? '');

    setActiveTab('profile');
    setShowModal(true);
  };

  const closeModal = () => { setShowModal(false); setEditing(null); };

  // ── Toggle eligibility checkbox ──
  const toggleSubject = (subjectId: number) => {
    setEligibilitySubjectIds(prev => {
      const next = new Set(prev);
      next.has(subjectId) ? next.delete(subjectId) : next.add(subjectId);
      return next;
    });
  };

  const toggleDeptExpanded = (deptId: number) => {
    setEligibilityExpanded(prev => {
      const next = new Set(prev);
      next.has(deptId) ? next.delete(deptId) : next.add(deptId);
      return next;
    });
  };

  const selectAllInDept = (subjectIds: number[]) => {
    setEligibilitySubjectIds(prev => {
      const next = new Set(prev);
      subjectIds.forEach(id => next.add(id));
      return next;
    });
  };

  const clearAllInDept = (subjectIds: number[]) => {
    setEligibilitySubjectIds(prev => {
      const next = new Set(prev);
      subjectIds.forEach(id => next.delete(id));
      return next;
    });
  };

  // ── Save (create or update) ──
  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!formDeptId) return;
    setSaving(true);
    setError('');

    try {
      const profilePayload = {
        name: formName,
        email: formEmail,
        phone: formPhone || undefined,
        designation: formDesignation || undefined,
        employeeId: formEmployeeId || undefined,
        departmentId: Number(formDeptId),
        isActive: formIsActive,
      };

      let teacherId: number;

      if (editing) {
        await api.update('teachers', editing.id, profilePayload);
        teacherId = editing.id;
      } else {
        const res = await api.create('teachers', profilePayload);
        teacherId = res.data.data.id;
      }

      // Atomically replace teaching eligibility
      await api.request('put', `/faculty-eligibility/${teacherId}`, {
        subjectIds: Array.from(eligibilitySubjectIds),
      });

      // Save workload (if any field filled)
      const hasWorkload = wlMaxWeek || wlMaxDay || wlMaxConsec || wlNotes;
      if (hasWorkload) {
        await api.request('put', `/faculty-workload/${teacherId}`, {
          maxPeriodsPerWeek: wlMaxWeek ? Number(wlMaxWeek) : null,
          maxPeriodsPerDay: wlMaxDay ? Number(wlMaxDay) : null,
          maxConsecutivePeriods: wlMaxConsec ? Number(wlMaxConsec) : null,
          notes: wlNotes || null,
        });
      }

      setNotice(editing ? 'Faculty member updated.' : 'Faculty member created.');
      closeModal();
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Save failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  // ── Delete ──
  const handleDelete = async (f: FacultyMember) => {
    if (!window.confirm(`Delete faculty member "${f.name}"? This will remove all their eligibility and availability rules.`)) return;
    try {
      await api.delete('teachers', f.id);
      setNotice('Faculty member deleted.');
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Delete failed.');
    }
  };

  // ── Load availability for a faculty member ──
  const openAvailability = async (f: FacultyMember) => {
    setAvailFacultyId(f.id);
    setAvailLoading(true);
    try {
      const res = await api.request('get', `/faculty-availability/${f.id}`);
      setAvailRules(res.data.data ?? []);
    } catch {
      setAvailRules([]);
    } finally {
      setAvailLoading(false);
    }
  };

  const closeAvailability = () => { setAvailFacultyId(null); setAvailRules([]); };

  // Cycle through availability states: available → hard → soft → available
  const cycleAvailability = (day: string, slotId: number | null) => {
    const current = getAvailabilityStatus(availRules, day, slotId);
    const next: AvailabilityStatus = current === 'available' ? 'hard' : current === 'hard' ? 'soft' : 'available';

    setAvailRules(prev => {
      const without = prev.filter(r => !(r.day === day && r.timeSlotId === slotId));
      if (next === 'available') return without; // no record = available (by design)
      return [...without, {
        id: -Date.now(), // temp id
        day,
        timeSlotId: slotId,
        isAvailable: false,
        isSoft: next === 'soft',
        timeSlot: timeSlots.find(s => s.id === slotId) ?? null,
      }];
    });
  };

  const saveAvailability = async () => {
    if (!availFacultyId) return;
    setAvailSaving(true);
    try {
      const rules = availRules
        .filter(r => !r.isAvailable) // only persist non-available rules (available = no record)
        .map(r => ({
          day: r.day,
          timeSlotId: r.timeSlotId ?? null,
          isAvailable: r.isAvailable,
          isSoft: r.isSoft,
          note: r.note,
        }));
      await api.request('put', `/faculty-availability/${availFacultyId}`, { rules });
      setNotice('Availability saved.');
      closeAvailability();
      await loadAll();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to save availability.');
    } finally {
      setAvailSaving(false);
    }
  };

  // ── Derived data ──
  const subjectGroups = groupSubjectsByDepartment(subjects, departments);
  const days = uniqueDays(timeSlots);
  const availFaculty = faculty.find(f => f.id === availFacultyId);

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Users className="text-blue-400 w-6 h-6" />
            Faculty
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Manage faculty profiles, teaching eligibility, workload limits, and availability.
          </p>
        </div>
        <button
          id="btn-add-faculty"
          onClick={openAdd}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} /> Add Faculty
        </button>
      </div>

      {/* Notices */}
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

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1"><span className="text-emerald-400 font-bold">✓</span> Available</span>
        <span className="flex items-center gap-1"><span className="text-red-400 font-bold">✗</span> Hard unavailable</span>
        <span className="flex items-center gap-1"><span className="text-amber-400 font-bold">⚠</span> Soft preference</span>
        <span className="ml-2 flex items-center gap-1"><Info size={11} /> No record = available by default</span>
      </div>

      {/* Faculty Table */}
      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 py-12 justify-center">
          <Loader2 className="animate-spin" size={20} /> Loading faculty...
        </div>
      ) : faculty.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <Users size={40} className="mx-auto mb-3 opacity-30" />
          <p className="text-sm">No faculty members yet. Click "Add Faculty" to get started.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#2a2e37] overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[#16181d]">
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Employee ID</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Home Dept</th>
                <th className="px-4 py-3">Eligible Subjects</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2e37]">
              {faculty.map((f) => (
                <tr key={f.id} className="bg-[#0f1115] hover:bg-[#16181d] transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium text-white">{f.name}</p>
                    <p className="text-xs text-gray-500">{f.email}</p>
                  </td>
                  <td className="px-4 py-3 text-gray-300">{f.employeeId ?? <span className="text-gray-600 italic">—</span>}</td>
                  <td className="px-4 py-3 text-gray-300">{f.designation ?? <span className="text-gray-600 italic">—</span>}</td>
                  <td className="px-4 py-3">
                    {f.department ? (
                      <span className="inline-flex items-center gap-1 bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded text-xs font-medium">
                        {f.department.code}
                      </span>
                    ) : (
                      <span className="text-gray-600 text-xs italic">Unknown</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {(f.eligibilities?.length ?? 0) === 0 ? (
                      <span className="text-gray-600 text-xs italic">None configured</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded text-xs font-medium">
                        <BookOpen size={10} /> {f.eligibilities!.length} subject{f.eligibilities!.length !== 1 ? 's' : ''}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3"><StatusBadge isActive={f.isActive} /></td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-end">
                      <button
                        id={`btn-availability-${f.id}`}
                        onClick={() => openAvailability(f)}
                        title="Configure availability"
                        className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-amber-400 transition-colors"
                      >
                        <Clock3 size={14} />
                      </button>
                      <button
                        id={`btn-edit-faculty-${f.id}`}
                        onClick={() => openEdit(f)}
                        title="Edit faculty"
                        className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-blue-400 transition-colors"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        id={`btn-delete-faculty-${f.id}`}
                        onClick={() => handleDelete(f)}
                        title="Delete faculty"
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

      {/* ───────────────────────────────────────────────────────────────────
          ADD / EDIT MODAL
      ─────────────────────────────────────────────────────────────────── */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#16181d] border border-[#2a2e37] rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2e37]">
              <h2 className="text-lg font-semibold text-white">
                {editing ? `Edit — ${editing.name}` : 'Add Faculty Member'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-white"><X size={18} /></button>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-[#2a2e37] px-6">
              {(['profile', 'eligibility', 'workload'] as ActiveTab[]).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`py-3 px-4 text-sm font-medium capitalize border-b-2 transition-colors -mb-px ${
                    activeTab === tab
                      ? 'border-blue-500 text-blue-400'
                      : 'border-transparent text-gray-500 hover:text-gray-300'
                  }`}
                >
                  {tab === 'profile' && <span className="flex items-center gap-1.5"><Users size={13} /> Profile</span>}
                  {tab === 'eligibility' && <span className="flex items-center gap-1.5"><BookOpen size={13} /> Teaching Eligibility</span>}
                  {tab === 'workload' && <span className="flex items-center gap-1.5"><BarChart3 size={13} /> Workload</span>}
                </button>
              ))}
            </div>

            {/* Modal Body */}
            <form id="faculty-form" onSubmit={handleSave} className="flex-1 overflow-y-auto">
              {/* ── Profile Tab ── */}
              {activeTab === 'profile' && (
                <div className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <label className="block text-xs font-medium text-gray-400 mb-1">Full Name <span className="text-red-400">*</span></label>
                      <input
                        id="faculty-name"
                        required
                        value={formName}
                        onChange={e => setFormName(e.target.value)}
                        placeholder="Prof. Jane Smith"
                        className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Email <span className="text-red-400">*</span></label>
                      <input
                        id="faculty-email"
                        type="email"
                        required
                        value={formEmail}
                        onChange={e => setFormEmail(e.target.value)}
                        placeholder="jane.smith@college.edu"
                        className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Employee ID</label>
                      <input
                        id="faculty-employeeId"
                        value={formEmployeeId}
                        onChange={e => setFormEmployeeId(e.target.value)}
                        placeholder="EMP-1042"
                        className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Phone</label>
                      <input
                        id="faculty-phone"
                        value={formPhone}
                        onChange={e => setFormPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Designation</label>
                      <input
                        id="faculty-designation"
                        value={formDesignation}
                        onChange={e => setFormDesignation(e.target.value)}
                        placeholder="Assistant Professor"
                        className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Home Department <span className="text-red-400">*</span></label>
                      <select
                        id="faculty-deptId"
                        required
                        value={formDeptId}
                        onChange={e => setFormDeptId(Number(e.target.value))}
                        className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="">Select department…</option>
                        {departments.map(d => (
                          <option key={d.id} value={d.id}>{d.code} — {d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-2 flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setFormIsActive(v => !v)}
                        className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${formIsActive ? 'bg-blue-600' : 'bg-gray-600'}`}
                      >
                        <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform mt-0.5 ${formIsActive ? 'translate-x-4' : 'translate-x-0.5'}`} />
                      </button>
                      <span className="text-sm text-gray-300">Active faculty member</span>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Teaching Eligibility Tab ── */}
              {activeTab === 'eligibility' && (
                <div className="p-6 space-y-4">
                  <p className="text-xs text-gray-500">
                    Select all subjects this faculty member <strong className="text-gray-300">can teach</strong>.
                    Cross-department eligibility is fully supported — a faculty in Mechanical can be eligible for FE subjects.
                    This is separate from semester teaching assignments.
                  </p>
                  <div className="text-xs text-gray-500">
                    <strong className="text-blue-400">{eligibilitySubjectIds.size}</strong> subject{eligibilitySubjectIds.size !== 1 ? 's' : ''} selected
                  </div>
                  {subjectGroups.length === 0 ? (
                    <p className="text-sm text-gray-600 italic">No subjects found. Create subjects first.</p>
                  ) : (
                    <div className="space-y-2">
                      {subjectGroups.map(({ dept, subjects: deptSubjects }) => {
                        const isExpanded = eligibilityExpanded.has(dept.id);
                        const selectedCount = deptSubjects.filter(s => eligibilitySubjectIds.has(s.id)).length;
                        const allSelected = selectedCount === deptSubjects.length;

                        return (
                          <div key={dept.id} className="border border-[#2a2e37] rounded-lg overflow-hidden">
                            {/* Department header */}
                            <div className="flex items-center justify-between px-4 py-2.5 bg-[#1a1d24] cursor-pointer"
                              onClick={() => toggleDeptExpanded(dept.id)}>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-blue-400 bg-blue-500/10 px-1.5 py-0.5 rounded">{dept.code}</span>
                                <span className="text-sm font-medium text-gray-200">{dept.name}</span>
                                {selectedCount > 0 && (
                                  <span className="text-xs text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded">
                                    {selectedCount}/{deptSubjects.length}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={e => { e.stopPropagation(); allSelected ? clearAllInDept(deptSubjects.map(s => s.id)) : selectAllInDept(deptSubjects.map(s => s.id)); }}
                                  className="text-xs text-gray-500 hover:text-blue-400 px-2 py-0.5 rounded hover:bg-blue-500/10 transition-colors"
                                >
                                  {allSelected ? 'Clear all' : 'Select all'}
                                </button>
                                {isExpanded ? <ChevronUp size={14} className="text-gray-500" /> : <ChevronDown size={14} className="text-gray-500" />}
                              </div>
                            </div>

                            {/* Subject list */}
                            {isExpanded && (
                              <div className="divide-y divide-[#2a2e37]">
                                {deptSubjects.map(s => {
                                  const checked = eligibilitySubjectIds.has(s.id);
                                  return (
                                    <label
                                      key={s.id}
                                      className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#1a1d24] cursor-pointer transition-colors"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => toggleSubject(s.id)}
                                        className={`flex-shrink-0 transition-colors ${checked ? 'text-blue-400' : 'text-gray-600 hover:text-gray-400'}`}
                                      >
                                        {checked ? <CheckSquare size={16} /> : <Square size={16} />}
                                      </button>
                                      <div className="min-w-0">
                                        <span className="text-sm text-gray-200">{s.name}</span>
                                        <span className="ml-2 text-xs text-gray-500">{s.code}</span>
                                      </div>
                                    </label>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ── Workload Tab ── */}
              {activeTab === 'workload' && (
                <div className="p-6 space-y-5">
                  <p className="text-xs text-gray-500">
                    Configure optional per-faculty workload limits. Leave blank to use no specific limit for that dimension.
                    College-wide scheduling policy defaults will be defined in a future configuration step.
                  </p>

                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Max Periods / Week</label>
                      <input
                        id="wl-max-week"
                        type="number"
                        min="1" max="500"
                        value={wlMaxWeek}
                        onChange={e => setWlMaxWeek(e.target.value)}
                        placeholder="e.g. 20"
                        className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Max Periods / Day</label>
                      <input
                        id="wl-max-day"
                        type="number"
                        min="1" max="100"
                        value={wlMaxDay}
                        onChange={e => setWlMaxDay(e.target.value)}
                        placeholder="e.g. 6"
                        className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">Max Consecutive</label>
                      <input
                        id="wl-max-consec"
                        type="number"
                        min="1" max="20"
                        value={wlMaxConsec}
                        onChange={e => setWlMaxConsec(e.target.value)}
                        placeholder="e.g. 3"
                        className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">Admin Notes</label>
                    <textarea
                      id="wl-notes"
                      value={wlNotes}
                      onChange={e => setWlNotes(e.target.value)}
                      placeholder="Optional notes about this faculty member's workload arrangement…"
                      rows={3}
                      className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 resize-none"
                    />
                  </div>

                  {(wlMaxWeek || wlMaxDay || wlMaxConsec) && (
                    <div className="bg-blue-500/10 border border-blue-500/20 rounded-lg px-4 py-3 text-xs text-blue-300">
                      <Info size={12} className="inline mr-1" />
                      These limits are stored as faculty-specific configuration. They will be used by the scheduler in a future phase.
                      Blank fields mean no specific limit has been set for that dimension.
                    </div>
                  )}
                </div>
              )}
            </form>

            {/* Modal Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-[#2a2e37] bg-[#16181d]">
              <button onClick={closeModal} type="button" className="text-sm text-gray-400 hover:text-white transition-colors">
                Cancel
              </button>
              <button
                type="submit"
                form="faculty-form"
                disabled={saving || !formDeptId}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                {saving && <Loader2 size={14} className="animate-spin" />}
                {editing ? 'Save Changes' : 'Create Faculty'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────────────────────────────────────────────────────────────────
          AVAILABILITY PANEL (separate from modal)
      ─────────────────────────────────────────────────────────────────── */}
      {availFacultyId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#16181d] border border-[#2a2e37] rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2e37]">
              <div>
                <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                  <Clock3 className="text-amber-400" size={18} />
                  Availability — {availFaculty?.name}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Click each cell to cycle: <span className="text-emerald-400">✓</span> Available →
                  <span className="text-red-400"> ✗</span> Hard →
                  <span className="text-amber-400"> ⚠</span> Soft → repeat
                </p>
              </div>
              <button onClick={closeAvailability} className="text-gray-400 hover:text-white"><X size={18} /></button>
            </div>

            {/* Grid body */}
            <div className="flex-1 overflow-auto p-6">
              {availLoading ? (
                <div className="flex items-center gap-2 text-gray-400 py-8 justify-center">
                  <Loader2 className="animate-spin" size={18} /> Loading availability...
                </div>
              ) : timeSlots.length === 0 ? (
                <div className="text-center py-8 text-gray-500 text-sm">
                  No time slots configured yet. Create time slots first.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="text-xs">
                    <thead>
                      <tr>
                        <th className="px-3 py-2 text-left text-gray-500 font-semibold w-32">Time Slot</th>
                        {days.map(day => (
                          <th key={day} className="px-3 py-2 text-center text-gray-400 font-semibold min-w-[80px]">
                            {day}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2a2e37]">
                      {/* Whole-day row */}
                      <tr className="bg-[#0f1115]">
                        <td className="px-3 py-2 text-gray-500 italic">Whole day</td>
                        {days.map(day => (
                          <td key={day} className="px-3 py-2 text-center">
                            <div className="flex justify-center">
                              <AvailabilityCell
                                status={getAvailabilityStatus(availRules, day, null)}
                                onClick={() => cycleAvailability(day, null)}
                              />
                            </div>
                          </td>
                        ))}
                      </tr>
                      {/* Per-slot rows */}
                      {timeSlots
                        .filter((s, i, arr) => arr.findIndex(x => x.day === s.day && x.startTime === s.startTime) === i)
                        .reduce((slots: TimeSlot[], slot) => {
                          if (!slots.find(s => s.startTime === slot.startTime && s.endTime === slot.endTime)) slots.push(slot);
                          return slots;
                        }, [])
                        .sort((a, b) => a.startTime.localeCompare(b.startTime))
                        .map(templateSlot => (
                          <tr key={`${templateSlot.startTime}-${templateSlot.endTime}`} className="bg-[#0f1115] hover:bg-[#16181d] transition-colors">
                            <td className="px-3 py-2 text-gray-400 whitespace-nowrap">
                              {templateSlot.startTime} – {templateSlot.endTime}
                            </td>
                            {days.map(day => {
                              const slot = timeSlots.find(s => s.day === day && s.startTime === templateSlot.startTime && s.endTime === templateSlot.endTime);
                              return (
                                <td key={day} className="px-3 py-2 text-center">
                                  {slot ? (
                                    <div className="flex justify-center">
                                      <AvailabilityCell
                                        status={getAvailabilityStatus(availRules, day, slot.id)}
                                        onClick={() => cycleAvailability(day, slot.id)}
                                      />
                                    </div>
                                  ) : (
                                    <span className="text-gray-700">—</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4 border-t border-[#2a2e37]">
              <div className="text-xs text-gray-500">
                {availRules.filter(r => !r.isAvailable).length} restriction{availRules.filter(r => !r.isAvailable).length !== 1 ? 's' : ''} configured
              </div>
              <div className="flex gap-3">
                <button onClick={closeAvailability} className="text-sm text-gray-400 hover:text-white transition-colors">Cancel</button>
                <button
                  id="btn-save-availability"
                  onClick={saveAvailability}
                  disabled={availSaving}
                  className="flex items-center gap-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  {availSaving && <Loader2 size={14} className="animate-spin" />}
                  Save Availability
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
