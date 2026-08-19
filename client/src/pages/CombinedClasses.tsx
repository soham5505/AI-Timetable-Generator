import { useEffect, useState, type FormEvent } from 'react';
import {
  Network,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  BookOpen,
  Users,
  GitFork,
  ChevronDown,
  ChevronUp,
  Check
} from 'lucide-react';
import api from '../services/api';

type Subject = {
  id: number;
  name: string;
  code: string;
  credits: number;
  department?: { id: number; name: string; code: string };
};

type Division = {
  id: number;
  name: string;
  enrollment: number;
  isActive?: boolean;
  academicYear?: { id: number; name: string };
  academicLevel?: {
    id: number;
    name: string;
    program?: { id: number; name: string; code: string };
  };
};

type TeachingRequirement = {
  id: number;
  sessionsPerWeek: number;
  batchRequired: boolean;
  sessionType?: { id: number; name: string; code: string; durationMinutes: number };
  resourceRequirements?: { resourceType: string }[];
};

type CombinedClass = {
  id: number;
  name: string;
  code: string;
  subjectId: number;
  subject?: Subject;
  divisions?: Division[];
  teachingRequirements?: TeachingRequirement[];
};

export default function CombinedClasses() {
  const [combinedClasses, setCombinedClasses] = useState<CombinedClass[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<CombinedClass | null>(null);

  // Form state
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formSubjectId, setFormSubjectId] = useState<number | ''>('');
  const [formDivisionIds, setFormDivisionIds] = useState<number[]>([]);

  // Division picker dropdown state
  const [showDivPicker, setShowDivPicker] = useState(false);

  // Expanded card state for teaching requirements
  const [expandedId, setExpandedId] = useState<number | null>(null);

  // Cascading filter state for division picker
  const [filterPickerProgram, setFilterPickerProgram] = useState<string>('');
  const [filterPickerLevel, setFilterPickerLevel] = useState<string>('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [ccRes, subRes, divRes] = await Promise.all([
        api.list('combined-classes'),
        api.list('subjects'),
        api.list('divisions'),
      ]);
      setCombinedClasses(ccRes.data.data ?? []);
      setSubjects(subRes.data.data ?? []);
      setDivisions(divRes.data.data ?? []);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to load data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  const resetForm = () => {
    setFormName('');
    setFormCode('');
    setFormSubjectId('');
    setFormDivisionIds([]);
    setShowDivPicker(false);
    setFilterPickerProgram('');
    setFilterPickerLevel('');
  };

  const openAdd = () => {
    setEditing(null);
    resetForm();
    setShowModal(true);
  };

  const openEdit = (cc: CombinedClass) => {
    setEditing(cc);
    setFormName(cc.name);
    setFormCode(cc.code);
    setFormSubjectId(cc.subjectId);
    setFormDivisionIds(cc.divisions?.map(d => d.id) ?? []);
    setShowDivPicker(false);
    setFilterPickerProgram('');
    setFilterPickerLevel('');
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
    resetForm();
  };

  const toggleDivision = (divId: number) => {
    setFormDivisionIds(prev =>
      prev.includes(divId) ? prev.filter(id => id !== divId) : [...prev, divId]
    );
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setError('Name is required.');
      return;
    }
    if (!formCode.trim()) {
      setError('Code is required.');
      return;
    }
    if (!formSubjectId) {
      setError('Subject is required.');
      return;
    }
    if (formDivisionIds.length < 2) {
      setError('At least 2 divisions must be selected.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const payload = {
        name: formName.trim(),
        code: formCode.trim().toUpperCase(),
        subjectId: Number(formSubjectId),
        divisionIds: formDivisionIds,
      };
      if (editing) {
        await api.update('combined-classes', editing.id, payload);
        setNotice('Combined class updated successfully.');
      } else {
        await api.create('combined-classes', payload);
        setNotice('Combined class created successfully.');
      }
      closeModal();
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to save combined class.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cc: CombinedClass) => {
    if (!window.confirm(`Delete combined class "${cc.name}" (${cc.code})?`)) return;
    try {
      await api.delete('combined-classes', cc.id);
      setNotice('Combined class deleted.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Delete failed.');
    }
  };

  // Unique programs and levels for cascading picker filter
  const pickerPrograms = Array.from(
    new Map(
      divisions
        .filter(d => d.academicLevel?.program)
        .map(d => [d.academicLevel!.program!.id, d.academicLevel!.program!])
    ).values()
  );

  const pickerLevels = Array.from(
    new Map(
      divisions
        .filter(d =>
          d.academicLevel &&
          (!filterPickerProgram || String(d.academicLevel.program?.id) === filterPickerProgram)
        )
        .map(d => [d.academicLevel!.id, d.academicLevel!])
    ).values()
  );

  const filteredPickerDivisions = divisions.filter(d => {
    if (filterPickerProgram && String(d.academicLevel?.program?.id) !== filterPickerProgram) return false;
    if (filterPickerLevel && String(d.academicLevel?.id) !== filterPickerLevel) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Network className="text-teal-400 w-6 h-6" />
            Combined Classes
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Manage multi-division combined teaching sessions (e.g. ILOC, common electives) attended by multiple divisions simultaneously.
          </p>
        </div>
        <button
          id="btn-add-combined-class"
          onClick={openAdd}
          className="flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-teal-600/20"
        >
          <Plus size={16} /> New Combined Class
        </button>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#16181d] border border-[#2a2e37] p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-teal-500/10 text-teal-400 rounded-lg">
            <Network size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{combinedClasses.length}</div>
            <div className="text-xs text-gray-400">Combined Classes</div>
          </div>
        </div>

        <div className="bg-[#16181d] border border-[#2a2e37] p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-purple-500/10 text-purple-400 rounded-lg">
            <GitFork size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">
              {combinedClasses.reduce((sum, cc) => sum + (cc.divisions?.length ?? 0), 0)}
            </div>
            <div className="text-xs text-gray-400">Total Division Links</div>
          </div>
        </div>

        <div className="bg-[#16181d] border border-[#2a2e37] p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg">
            <BookOpen size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">
              {combinedClasses.reduce((sum, cc) => sum + (cc.teachingRequirements?.length ?? 0), 0)}
            </div>
            <div className="text-xs text-gray-400">Teaching Requirements</div>
          </div>
        </div>
      </div>

      {/* Error & Notice */}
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

      {/* Main List */}
      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 py-12 justify-center">
          <Loader2 className="animate-spin" size={20} /> Loading combined classes...
        </div>
      ) : combinedClasses.length === 0 ? (
        <div className="text-center py-16 text-gray-500 bg-[#16181d] border border-[#2a2e37] rounded-xl">
          <Network size={40} className="mx-auto mb-3 opacity-30 text-teal-400" />
          <p className="text-sm font-medium">No combined classes yet.</p>
          <p className="text-xs text-gray-600 mt-1">
            Create a combined class for shared sessions across multiple divisions.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {combinedClasses.map((cc) => {
            const isExpanded = expandedId === cc.id;
            return (
              <div
                key={cc.id}
                className="bg-[#16181d] border border-teal-500/25 rounded-xl p-5 hover:border-teal-500/50 transition-all flex flex-col gap-3"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded font-mono">
                        {cc.code}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-white mt-1">{cc.name}</h3>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      id={`btn-edit-cc-${cc.id}`}
                      onClick={() => openEdit(cc)}
                      className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-teal-400 transition-colors"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      id={`btn-delete-cc-${cc.id}`}
                      onClick={() => handleDelete(cc)}
                      className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Subject */}
                {cc.subject && (
                  <div className="flex items-center gap-2 text-xs">
                    <BookOpen size={13} className="text-blue-400" />
                    <span className="text-gray-400">Subject:</span>
                    <span className="text-white font-medium">
                      {cc.subject.code} — {cc.subject.name}
                    </span>
                  </div>
                )}

                {/* Participating Divisions */}
                <div>
                  <div className="flex items-center gap-1 text-xs text-gray-500 mb-1.5">
                    <Users size={12} className="text-purple-400" />
                    <span>{cc.divisions?.length ?? 0} Division{(cc.divisions?.length ?? 0) !== 1 ? 's' : ''}:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {cc.divisions?.map(div => (
                      <span
                        key={div.id}
                        className="text-[11px] bg-teal-500/10 text-teal-300 border border-teal-500/20 px-2 py-0.5 rounded-full"
                      >
                        {div.name}
                        {div.academicLevel?.program ? ` (${div.academicLevel.program.code})` : ''}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Teaching Requirements Accordion */}
                {cc.teachingRequirements && cc.teachingRequirements.length > 0 && (
                  <div className="border-t border-[#2a2e37] pt-2">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : cc.id)}
                      className="flex items-center justify-between w-full text-xs text-gray-400 hover:text-white transition-colors"
                    >
                      <span className="flex items-center gap-1">
                        <BookOpen size={12} />
                        {cc.teachingRequirements.length} Teaching Requirement{cc.teachingRequirements.length !== 1 ? 's' : ''}
                      </span>
                      {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                    </button>
                    {isExpanded && (
                      <div className="mt-2 space-y-1.5">
                        {cc.teachingRequirements.map(tr => (
                          <div key={tr.id} className="p-2 bg-[#0f1115] rounded-lg border border-[#2a2e37] text-[11px] text-gray-300">
                            <div className="flex items-center justify-between">
                              <span className="font-medium text-white">
                                {tr.sessionType?.name ?? 'Session'}
                              </span>
                              <span className="text-gray-400 font-mono">
                                {tr.sessionsPerWeek}×/wk — {tr.sessionType?.durationMinutes ?? '?'}m
                              </span>
                            </div>
                            <div className="flex gap-2 mt-1">
                              {tr.batchRequired && (
                                <span className="text-[10px] text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20">
                                  Batch Split
                                </span>
                              )}
                              {tr.resourceRequirements?.[0] && (
                                <span className="text-[10px] text-purple-300 bg-purple-500/10 px-1.5 py-0.5 rounded border border-purple-500/20">
                                  {tr.resourceRequirements[0].resourceType}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="bg-[#16181d] border border-[#2a2e37] rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#2a2e37]">
              <h2 className="text-lg font-semibold text-white flex items-center gap-2">
                <Network className="text-teal-400 w-5 h-5" />
                {editing ? 'Edit Combined Class' : 'New Combined Class'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto max-h-[80vh]">
              {/* Section 1: Identification */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-teal-400 uppercase tracking-wider">
                  1. Identification
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Name <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="cc-form-name"
                      type="text"
                      required
                      placeholder="e.g. ILOC Batch 2025"
                      value={formName}
                      onChange={e => setFormName(e.target.value)}
                      className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Code <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="cc-form-code"
                      type="text"
                      required
                      placeholder="e.g. ILOC-25"
                      value={formCode}
                      onChange={e => setFormCode(e.target.value.toUpperCase())}
                      className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-teal-500 font-mono uppercase"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Subject <span className="text-red-400">*</span>
                    <span className="ml-1 text-[10px] text-gray-500">(All TeachingRequirements for this class must use this subject)</span>
                  </label>
                  <select
                    id="cc-form-subject"
                    required
                    value={formSubjectId}
                    onChange={e => setFormSubjectId(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="">Select Subject...</option>
                    {subjects.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name} ({s.department?.code ?? 'Dept'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Section 2: Participating Divisions */}
              <div className="space-y-3 pt-2 border-t border-[#2a2e37]">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-purple-400 uppercase tracking-wider">
                    2. Participating Divisions
                  </div>
                  <span className={`text-xs font-medium ${formDivisionIds.length >= 2 ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {formDivisionIds.length} selected {formDivisionIds.length < 2 ? '(min 2)' : '✓'}
                  </span>
                </div>

                {/* Selected divisions pills */}
                {formDivisionIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {formDivisionIds.map(divId => {
                      const div = divisions.find(d => d.id === divId);
                      return (
                        <button
                          type="button"
                          key={divId}
                          onClick={() => toggleDivision(divId)}
                          className="flex items-center gap-1 text-[11px] bg-teal-500/15 text-teal-300 border border-teal-500/30 px-2 py-0.5 rounded-full hover:bg-red-500/15 hover:text-red-300 hover:border-red-500/30 transition-colors"
                        >
                          {div?.name ?? `Div #${divId}`}
                          {div?.academicLevel?.program && ` (${div.academicLevel.program.code})`}
                          <X size={10} />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Division picker */}
                <div className="border border-[#2a2e37] rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setShowDivPicker(v => !v)}
                    className="w-full flex items-center justify-between px-4 py-2.5 bg-[#0f1115] text-sm text-gray-300 hover:bg-[#1a1d23] transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <GitFork size={14} className="text-purple-400" />
                      Select Divisions...
                    </span>
                    {showDivPicker ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                  </button>

                  {showDivPicker && (
                    <div className="border-t border-[#2a2e37] bg-[#0d0f12]">
                      {/* Cascading filters */}
                      <div className="p-3 space-y-2 border-b border-[#2a2e37]">
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={filterPickerProgram}
                            onChange={e => { setFilterPickerProgram(e.target.value); setFilterPickerLevel(''); }}
                            className="bg-[#16181d] border border-[#2a2e37] rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500"
                          >
                            <option value="">All Programs</option>
                            {pickerPrograms.map(p => (
                              <option key={p.id} value={String(p.id)}>{p.code} — {p.name}</option>
                            ))}
                          </select>
                          <select
                            value={filterPickerLevel}
                            onChange={e => setFilterPickerLevel(e.target.value)}
                            className="bg-[#16181d] border border-[#2a2e37] rounded px-2 py-1.5 text-xs text-white focus:outline-none focus:border-teal-500"
                          >
                            <option value="">All Levels</option>
                            {pickerLevels.map(l => (
                              <option key={l.id} value={String(l.id)}>{l.name}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Division list */}
                      <div className="max-h-52 overflow-y-auto">
                        {filteredPickerDivisions.length === 0 ? (
                          <div className="px-4 py-3 text-xs text-gray-500 text-center">
                            No divisions match the current filters.
                          </div>
                        ) : (
                          filteredPickerDivisions.map(div => {
                            const isSelected = formDivisionIds.includes(div.id);
                            return (
                              <button
                                type="button"
                                key={div.id}
                                onClick={() => toggleDivision(div.id)}
                                className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors ${
                                  isSelected
                                    ? 'bg-teal-500/10 text-teal-300'
                                    : 'text-gray-300 hover:bg-[#16181d]'
                                }`}
                              >
                                <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                  isSelected
                                    ? 'bg-teal-600 border-teal-500'
                                    : 'border-[#3a3f4d]'
                                }`}>
                                  {isSelected && <Check size={11} className="text-white" />}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium truncate">{div.name}</div>
                                  <div className="text-[10px] text-gray-500 truncate">
                                    {div.academicLevel?.program?.code && `${div.academicLevel.program.code} / `}
                                    {div.academicLevel?.name}
                                    {div.academicYear && ` — ${div.academicYear.name}`}
                                  </div>
                                </div>
                                {div.enrollment != null && (
                                  <span className="text-[10px] text-gray-500 shrink-0">
                                    {div.enrollment} students
                                  </span>
                                )}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {formDivisionIds.length < 2 && (
                  <p className="text-[11px] text-amber-400 flex items-center gap-1">
                    <AlertTriangle size={11} /> A combined class requires at least 2 divisions.
                  </p>
                )}
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#2a2e37]">
                <button
                  type="button"
                  onClick={closeModal}
                  className="text-xs text-gray-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  id="btn-save-cc"
                  type="submit"
                  disabled={saving || formDivisionIds.length < 2}
                  className="flex items-center gap-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors shadow-lg shadow-teal-600/20"
                >
                  {saving && <Loader2 size={13} className="animate-spin" />}
                  {editing ? 'Save Changes' : 'Create Combined Class'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
