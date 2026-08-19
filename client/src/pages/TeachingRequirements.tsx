import { useEffect, useState, type FormEvent } from 'react';
import {
  BookOpen,
  Plus,
  Pencil,
  Trash2,
  X,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  Layers,
  Building2,
  Users,
  Clock,
  Sliders,
  Sparkles,
  Filter,
  Network,
  Boxes,
  UserCheck
} from 'lucide-react';
import api from '../services/api';

type ResourceType = 'CLASSROOM' | 'LAB' | 'WORKSHOP' | 'SEMINAR_ROOM' | 'OTHER';
type TargetType = 'division' | 'combinedClass';

type Teacher = {
  id: number;
  name: string;
  email: string;
  employeeId?: string | null;
  designation?: string | null;
  departmentId: number;
  department?: { id: number; name: string; code: string };
};

type Subject = {
  id: number;
  name: string;
  code: string;
  credits: number;
  departmentId: number;
  department?: { id: number; name: string; code: string };
};

type Batch = { id: number; name: string; enrollment: number; isActive: boolean };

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
  batches?: Batch[];
};

type CombinedClass = {
  id: number;
  name: string;
  code: string;
  subjectId: number;
  subject?: { id: number; name: string; code: string };
  divisions?: Division[];
};

type SessionType = {
  id: number;
  name: string;
  code: string;
  durationMinutes: number;
};

type ResourceRequirement = {
  id?: number;
  resourceType: ResourceType;
  minimumCapacity?: number | null;
  requiredCapabilities: string[];
  preferredCapabilities: string[];
  notes?: string | null;
};

type TeachingRequirement = {
  id: number;
  subjectId: number;
  divisionId?: number | null;
  combinedClassId?: number | null;
  sessionTypeId: number;
  sessionsPerWeek: number;
  durationMinutes?: number | null;
  batchRequired: boolean;
  isActive: boolean;
  teacherId?: number | null;
  teacher?: Teacher | null;
  notes?: string | null;
  subject?: Subject;
  division?: Division;
  combinedClass?: CombinedClass;
  sessionType?: SessionType;
  resourceRequirements?: ResourceRequirement[];
};

export default function TeachingRequirements() {
  const [requirements, setRequirements] = useState<TeachingRequirement[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [combinedClasses, setCombinedClasses] = useState<CombinedClass[]>([]);
  const [sessionTypes, setSessionTypes] = useState<SessionType[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Filters
  const [filterSubjectId, setFilterSubjectId] = useState<number | ''>('');
  const [filterDivisionId, setFilterDivisionId] = useState<number | ''>('');
  const [filterSessionTypeId, setFilterSessionTypeId] = useState<number | ''>('');
  const [filterTeacherId, setFilterTeacherId] = useState<number | ''>('');

  // Modal & Form state
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<TeachingRequirement | null>(null);

  const [formTargetType, setFormTargetType] = useState<TargetType>('division');
  const [formSubjectId, setFormSubjectId] = useState<number | ''>('');
  const [formTeacherId, setFormTeacherId] = useState<number | ''>('');
  const [formDivisionId, setFormDivisionId] = useState<number | ''>('');
  const [formCombinedClassId, setFormCombinedClassId] = useState<number | ''>('');
  const [formSessionTypeId, setFormSessionTypeId] = useState<number | ''>('');
  const [formSessionsPerWeek, setFormSessionsPerWeek] = useState<number>(3);
  const [formDurationMinutes, setFormDurationMinutes] = useState<string>('');
  const [formBatchRequired, setFormBatchRequired] = useState(false);
  const [formNotes, setFormNotes] = useState('');

  // Embedded Resource Requirement Form state
  const [formHasResourceReq, setFormHasResourceReq] = useState(true);
  const [formResourceType, setFormResourceType] = useState<ResourceType>('CLASSROOM');
  const [formMinCapacity, setFormMinCapacity] = useState<string>('');
  const [formReqCapabilities, setFormReqCapabilities] = useState<string>('');
  const [formPrefCapabilities, setFormPrefCapabilities] = useState<string>('');
  const [formResourceNotes, setFormResourceNotes] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [reqRes, subRes, divRes, stRes, ccRes, teachRes] = await Promise.all([
        api.list('teaching-requirements'),
        api.list('subjects'),
        api.list('divisions'),
        api.list('session-types'),
        api.list('combined-classes'),
        api.list('teachers'),
      ]);
      setRequirements(reqRes.data.data ?? []);
      setSubjects(subRes.data.data ?? []);
      setDivisions(divRes.data.data ?? []);
      setSessionTypes(stRes.data.data ?? []);
      setCombinedClasses(ccRes.data.data ?? []);
      setTeachers(teachRes.data.data ?? teachRes.data ?? []);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to load teaching requirements data.');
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
    setFormTargetType('division');
    setFormSubjectId('');
    setFormTeacherId('');
    setFormDivisionId('');
    setFormCombinedClassId('');
    setFormSessionTypeId('');
    setFormSessionsPerWeek(3);
    setFormDurationMinutes('');
    setFormBatchRequired(false);
    setFormNotes('');
    setFormHasResourceReq(true);
    setFormResourceType('CLASSROOM');
    setFormMinCapacity('');
    setFormReqCapabilities('');
    setFormPrefCapabilities('');
    setFormResourceNotes('');
  };

  const openAdd = () => {
    setEditing(null);
    resetForm();
    setShowModal(true);
  };

  const openEdit = (tr: TeachingRequirement) => {
    setEditing(tr);
    const targetType: TargetType = tr.combinedClassId ? 'combinedClass' : 'division';
    setFormTargetType(targetType);
    setFormSubjectId(tr.subjectId);
    setFormTeacherId(tr.teacherId ?? '');
    setFormDivisionId(tr.divisionId ?? '');
    setFormCombinedClassId(tr.combinedClassId ?? '');
    setFormSessionTypeId(tr.sessionTypeId);
    setFormSessionsPerWeek(tr.sessionsPerWeek);
    setFormDurationMinutes(tr.durationMinutes ? String(tr.durationMinutes) : '');
    setFormBatchRequired(tr.batchRequired);
    setFormNotes(tr.notes ?? '');

    const resReq = tr.resourceRequirements?.[0];
    if (resReq) {
      setFormHasResourceReq(true);
      setFormResourceType(resReq.resourceType || 'CLASSROOM');
      setFormMinCapacity(resReq.minimumCapacity ? String(resReq.minimumCapacity) : '');
      setFormReqCapabilities(resReq.requiredCapabilities ? resReq.requiredCapabilities.join(', ') : '');
      setFormPrefCapabilities(resReq.preferredCapabilities ? resReq.preferredCapabilities.join(', ') : '');
      setFormResourceNotes(resReq.notes ?? '');
    } else {
      setFormHasResourceReq(false);
      setFormResourceType('CLASSROOM');
      setFormMinCapacity('');
      setFormReqCapabilities('');
      setFormPrefCapabilities('');
      setFormResourceNotes('');
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditing(null);
  };

  // When a combined class is chosen, lock subject to the CC's subject
  const selectedCombinedClass = formCombinedClassId
    ? combinedClasses.find(cc => cc.id === Number(formCombinedClassId))
    : null;

  const handleCombinedClassChange = (ccId: number | '') => {
    setFormCombinedClassId(ccId);
    if (ccId) {
      const cc = combinedClasses.find(c => c.id === Number(ccId));
      if (cc) setFormSubjectId(cc.subjectId);
    }
  };

  // Active batches for selected division (informational display)
  const selectedDivision = formDivisionId
    ? divisions.find(d => d.id === Number(formDivisionId))
    : null;
  const activeBatches = selectedDivision?.batches?.filter(b => b.isActive) ?? [];

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();

    const hasTarget =
      (formTargetType === 'division' && formDivisionId !== '') ||
      (formTargetType === 'combinedClass' && formCombinedClassId !== '');

    if (!formSubjectId || !hasTarget || !formSessionTypeId) {
      setError('Subject, target (Division or Combined Class), and Session Type are required.');
      return;
    }

    setSaving(true);
    setError('');

    try {
      const parseCapabilities = (str: string) =>
        str.split(',').map((s) => s.trim()).filter(Boolean);

      const resourceRequirement = formHasResourceReq
        ? {
            resourceType: formResourceType,
            minimumCapacity: formMinCapacity ? Number(formMinCapacity) : undefined,
            requiredCapabilities: parseCapabilities(formReqCapabilities),
            preferredCapabilities: parseCapabilities(formPrefCapabilities),
            notes: formResourceNotes || undefined,
          }
        : null;

      const payload: any = {
        subjectId: Number(formSubjectId),
        sessionTypeId: Number(formSessionTypeId),
        sessionsPerWeek: Number(formSessionsPerWeek),
        durationMinutes: formDurationMinutes ? Number(formDurationMinutes) : undefined,
        batchRequired: formBatchRequired,
        teacherId: formTeacherId !== '' ? Number(formTeacherId) : null,
        notes: formNotes || undefined,
        resourceRequirement,
      };

      if (formTargetType === 'division') {
        payload.divisionId = Number(formDivisionId);
        payload.combinedClassId = null;
      } else {
        payload.combinedClassId = Number(formCombinedClassId);
        payload.divisionId = null;
      }

      if (editing) {
        await api.update('teaching-requirements', editing.id, payload);
        setNotice('Teaching requirement updated successfully.');
      } else {
        await api.create('teaching-requirements', payload);
        setNotice('Teaching requirement created successfully.');
      }

      closeModal();
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to save teaching requirement.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (tr: TeachingRequirement) => {
    const title = `${tr.subject?.code ?? 'Subject'} — ${
      tr.division?.name ?? tr.combinedClass?.name ?? 'Target'
    }`;
    if (!window.confirm(`Delete teaching requirement for ${title}?`)) return;

    try {
      await api.delete('teaching-requirements', tr.id);
      setNotice('Teaching requirement deleted.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Delete failed.');
    }
  };

  const filteredRequirements = requirements.filter((tr) => {
    if (filterSubjectId && tr.subjectId !== Number(filterSubjectId)) return false;
    if (filterDivisionId && tr.divisionId !== Number(filterDivisionId)) return false;
    if (filterSessionTypeId && tr.sessionTypeId !== Number(filterSessionTypeId)) return false;
    if (filterTeacherId && tr.teacherId !== Number(filterTeacherId)) return false;
    return true;
  });

  const totalSessions = filteredRequirements.reduce((sum, tr) => sum + tr.sessionsPerWeek, 0);
  const labRequirementsCount = filteredRequirements.filter(
    (tr) => tr.batchRequired || tr.resourceRequirements?.some((r) => r.resourceType === 'LAB')
  ).length;
  const combinedCount = filteredRequirements.filter(tr => tr.combinedClassId).length;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BookOpen className="text-blue-400 w-6 h-6" />
            Subject & Teaching Requirements
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Configure how subjects are delivered — to individual divisions or combined multi-division classes.
          </p>
        </div>
        <button
          id="btn-add-teaching-req"
          onClick={openAdd}
          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors shadow-lg shadow-blue-600/20"
        >
          <Plus size={16} /> Add Teaching Requirement
        </button>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-[#16181d] border border-[#2a2e37] p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-blue-500/10 text-blue-400 rounded-lg">
            <Layers size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{filteredRequirements.length}</div>
            <div className="text-xs text-gray-400">Total Requirements</div>
          </div>
        </div>

        <div className="bg-[#16181d] border border-[#2a2e37] p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-purple-500/10 text-purple-400 rounded-lg">
            <Clock size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{totalSessions}</div>
            <div className="text-xs text-gray-400">Weekly Sessions Total</div>
          </div>
        </div>

        <div className="bg-[#16181d] border border-[#2a2e37] p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-amber-500/10 text-amber-400 rounded-lg">
            <Building2 size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{labRequirementsCount}</div>
            <div className="text-xs text-gray-400">Lab / Batch Requirements</div>
          </div>
        </div>

        <div className="bg-[#16181d] border border-[#2a2e37] p-4 rounded-xl flex items-center gap-4">
          <div className="p-3 bg-teal-500/10 text-teal-400 rounded-lg">
            <Network size={20} />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{combinedCount}</div>
            <div className="text-xs text-gray-400">Combined Class Requirements</div>
          </div>
        </div>
      </div>

      {/* Error & Notice Banners */}
      {error && (
        <div className="flex items-center gap-2 bg-red-500/15 border border-red-500/30 text-red-400 px-4 py-3 rounded-lg text-sm">
          <AlertTriangle size={15} /> {error}
          <button className="ml-auto" onClick={() => setError('')}>
            <X size={14} />
          </button>
        </div>
      )}
      {notice && (
        <div className="flex items-center gap-2 bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 px-4 py-3 rounded-lg text-sm">
          <CheckCircle2 size={15} /> {notice}
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-[#16181d] border border-[#2a2e37] p-4 rounded-xl flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
          <Filter size={14} className="text-blue-400" /> Filter By:
        </div>

        <select
          id="filter-subject"
          value={filterSubjectId}
          onChange={(e) => setFilterSubjectId(e.target.value ? Number(e.target.value) : '')}
          className="bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 min-w-[180px]"
        >
          <option value="">All Subjects</option>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.code} — {s.name}
            </option>
          ))}
        </select>

        <select
          id="filter-division"
          value={filterDivisionId}
          onChange={(e) => setFilterDivisionId(e.target.value ? Number(e.target.value) : '')}
          className="bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 min-w-[180px]"
        >
          <option value="">All Divisions</option>
          {divisions.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} {d.academicLevel?.program ? `(${d.academicLevel.program.code})` : ''}
            </option>
          ))}
        </select>

        <select
          id="filter-session-type"
          value={filterSessionTypeId}
          onChange={(e) => setFilterSessionTypeId(e.target.value ? Number(e.target.value) : '')}
          className="bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 min-w-[160px]"
        >
          <option value="">All Session Types</option>
          {sessionTypes.map((st) => (
            <option key={st.id} value={st.id}>
              {st.code} — {st.name}
            </option>
          ))}
        </select>

        <select
          id="filter-teacher"
          value={filterTeacherId}
          onChange={(e) => setFilterTeacherId(e.target.value ? Number(e.target.value) : '')}
          className="bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500 min-w-[160px]"
        >
          <option value="">All Teachers</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} {t.department?.code ? `(${t.department.code})` : ''}
            </option>
          ))}
        </select>

        {(filterSubjectId || filterDivisionId || filterSessionTypeId || filterTeacherId) && (
          <button
            onClick={() => {
              setFilterSubjectId('');
              setFilterDivisionId('');
              setFilterSessionTypeId('');
              setFilterTeacherId('');
            }}
            className="text-xs text-gray-400 hover:text-white underline ml-auto"
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Main List */}
      {loading ? (
        <div className="flex items-center gap-2 text-gray-400 py-12 justify-center">
          <Loader2 className="animate-spin" size={20} /> Loading teaching requirements...
        </div>
      ) : filteredRequirements.length === 0 ? (
        <div className="text-center py-16 text-gray-500 bg-[#16181d] border border-[#2a2e37] rounded-xl">
          <BookOpen size={40} className="mx-auto mb-3 opacity-30 text-blue-400" />
          <p className="text-sm font-medium">No teaching requirements found.</p>
          <p className="text-xs text-gray-600 mt-1">Click "Add Teaching Requirement" above to define one.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRequirements.map((tr) => {
            const resReq = tr.resourceRequirements?.[0];
            const effectiveDuration = tr.durationMinutes ?? tr.sessionType?.durationMinutes ?? 60;
            const isCombined = !!tr.combinedClassId;

            return (
              <div
                key={tr.id}
                className={`bg-[#16181d] border rounded-xl p-5 space-y-4 hover:border-[#3a3f4d] transition-all flex flex-col justify-between ${
                  isCombined ? 'border-teal-500/30' : 'border-[#2a2e37]'
                }`}
              >
                <div>
                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded">
                          {tr.subject?.code ?? `Subject #${tr.subjectId}`}
                        </span>
                        {isCombined && (
                          <span className="text-[10px] font-semibold text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded border border-teal-500/20 flex items-center gap-1">
                            <Network size={10} /> Combined
                          </span>
                        )}
                        {tr.batchRequired && (
                          <span className="text-[10px] font-semibold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            Batch Split
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-white mt-1">
                        {tr.subject?.name ?? 'Subject'}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        id={`btn-edit-tr-${tr.id}`}
                        onClick={() => openEdit(tr)}
                        className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-blue-400 transition-colors"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        id={`btn-delete-tr-${tr.id}`}
                        onClick={() => handleDelete(tr)}
                        className="p-1.5 rounded hover:bg-[#2a2e37] text-gray-400 hover:text-red-400 transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {/* Target Details */}
                  <div className="mt-3 space-y-1.5 text-xs">
                    {isCombined ? (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-gray-300">
                          <span className="text-gray-500 flex items-center gap-1">
                            <Network size={13} className="text-teal-400" /> Combined Class:
                          </span>
                          <span className="font-medium text-white">
                            {tr.combinedClass?.name ?? `CC #${tr.combinedClassId}`}
                          </span>
                        </div>
                        {tr.combinedClass?.divisions && tr.combinedClass.divisions.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {tr.combinedClass.divisions.map(div => (
                              <span key={div.id} className="text-[10px] bg-teal-500/10 text-teal-300 border border-teal-500/20 px-1.5 py-0.5 rounded">
                                {div.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center justify-between text-gray-300">
                          <span className="text-gray-500 flex items-center gap-1">
                            <Users size={13} className="text-purple-400" /> Target Division:
                          </span>
                          <span className="font-medium text-white">{tr.division?.name ?? `Div #${tr.divisionId}`}</span>
                        </div>

                        {tr.division?.academicLevel?.program && (
                          <div className="flex items-center justify-between text-gray-400">
                            <span className="text-gray-500">Program / Level:</span>
                            <span>
                              {tr.division.academicLevel.program.code} — {tr.division.academicLevel.name}
                            </span>
                          </div>
                        )}

                        {/* Batch info for batchRequired divisions */}
                        {tr.batchRequired && tr.division?.batches && tr.division.batches.length > 0 && (
                          <div className="mt-1.5 p-2 bg-amber-500/5 rounded-lg border border-amber-500/15">
                            <div className="text-[10px] text-amber-400 font-medium mb-1 flex items-center gap-1">
                              <Boxes size={11} /> Active Batches ({tr.division.batches.length}):
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {tr.division.batches.map(b => (
                                <span key={b.id} className="text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/20 px-1.5 py-0.5 rounded">
                                  {b.name}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    <div className="flex items-center justify-between text-gray-300 pt-1 border-t border-[#2a2e37]/60">
                      <span className="text-gray-500 flex items-center gap-1">
                        <UserCheck size={13} className="text-blue-400" /> Assigned Faculty:
                      </span>
                      <span className={`font-medium ${tr.teacher ? 'text-blue-300' : 'text-gray-500 italic'}`}>
                        {tr.teacher?.name ?? (tr.teacherId ? `Teacher #${tr.teacherId}` : 'Unassigned')}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-gray-300 pt-1 border-t border-[#2a2e37]/60">
                      <span className="text-gray-500 flex items-center gap-1">
                        <Clock size={13} className="text-emerald-400" /> Delivery Format:
                      </span>
                      <span className="font-semibold text-emerald-300">
                        {tr.sessionsPerWeek} × {tr.sessionType?.name ?? 'Session'} ({effectiveDuration}m)
                      </span>
                    </div>
                  </div>

                  {/* Resource Requirement Box */}
                  {resReq && (
                    <div className="mt-3 p-3 bg-[#0f1115] rounded-lg border border-[#2a2e37] space-y-2 text-xs">
                      <div className="flex items-center justify-between font-medium text-gray-300">
                        <span className="flex items-center gap-1 text-purple-300">
                          <Building2 size={13} /> {resReq.resourceType} Required
                        </span>
                        {resReq.minimumCapacity && (
                          <span className="text-[11px] text-gray-400 font-mono">
                            Min Cap: {resReq.minimumCapacity}
                          </span>
                        )}
                      </div>

                      {resReq.requiredCapabilities.length > 0 && (
                        <div className="flex flex-wrap gap-1 items-center">
                          <span className="text-[10px] text-gray-500">Must Have:</span>
                          {resReq.requiredCapabilities.map((cap, i) => (
                            <span key={i} className="text-[10px] bg-blue-500/10 text-blue-300 border border-blue-500/20 px-1.5 py-0.5 rounded">
                              {cap}
                            </span>
                          ))}
                        </div>
                      )}

                      {resReq.preferredCapabilities.length > 0 && (
                        <div className="flex flex-wrap gap-1 items-center">
                          <span className="text-[10px] text-gray-500">Preferred:</span>
                          {resReq.preferredCapabilities.map((cap, i) => (
                            <span key={i} className="text-[10px] bg-purple-500/10 text-purple-300 border border-purple-500/20 px-1.5 py-0.5 rounded">
                              {cap}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {tr.notes && (
                  <div className="text-[11px] text-gray-500 italic pt-2 border-t border-[#2a2e37]/40">
                    "{tr.notes}"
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
                <Sliders className="text-blue-400 w-5 h-5" />
                {editing ? 'Edit Teaching Requirement' : 'Add Teaching Requirement'}
              </h2>
              <button onClick={closeModal} className="text-gray-400 hover:text-white">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto max-h-[80vh]">
              {/* Section 1: Target Type Selector */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
                  1. Target Type
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setFormTargetType('division');
                      setFormCombinedClassId('');
                    }}
                    className={`flex-1 flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                      formTargetType === 'division'
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                        : 'bg-[#0f1115] border-[#2a2e37] text-gray-400 hover:border-[#3a3f4d]'
                    }`}
                  >
                    <Users size={15} />
                    Division Requirement
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormTargetType('combinedClass');
                      setFormDivisionId('');
                      setFormBatchRequired(false);
                    }}
                    className={`flex-1 flex items-center gap-2 px-4 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                      formTargetType === 'combinedClass'
                        ? 'bg-teal-600/20 border-teal-500 text-teal-300'
                        : 'bg-[#0f1115] border-[#2a2e37] text-gray-400 hover:border-[#3a3f4d]'
                    }`}
                  >
                    <Network size={15} />
                    Combined Class
                  </button>
                </div>
              </div>

              {/* Section 2: Target & Subject Binding */}
              <div className="space-y-3 pt-2 border-t border-[#2a2e37]">
                <div className="text-xs font-semibold text-blue-400 uppercase tracking-wider">
                  2. Academic Target & Subject
                </div>

                {formTargetType === 'division' ? (
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Target Division <span className="text-red-400">*</span>
                    </label>
                    <select
                      id="tr-form-division"
                      value={formDivisionId}
                      onChange={(e) => setFormDivisionId(e.target.value ? Number(e.target.value) : '')}
                      className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="">Select Division...</option>
                      {divisions.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} {d.academicLevel?.program ? `(${d.academicLevel.program.code})` : ''}
                        </option>
                      ))}
                    </select>

                    {/* Active batches informational panel */}
                    {formBatchRequired && formDivisionId !== '' && activeBatches.length > 0 && (
                      <div className="mt-2 p-3 bg-amber-500/5 rounded-lg border border-amber-500/20">
                        <div className="text-[10px] text-amber-400 font-semibold mb-1.5 flex items-center gap-1">
                          <Boxes size={11} /> Active Batches — this requirement will expand to:
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {activeBatches.map(b => (
                            <span key={b.id} className="text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/20 px-2 py-0.5 rounded-full">
                              {b.name} ({b.enrollment})
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {formBatchRequired && formDivisionId !== '' && activeBatches.length === 0 && (
                      <div className="mt-2 p-2.5 bg-red-500/10 rounded-lg border border-red-500/20 text-[10px] text-red-400">
                        ⚠ No active batches found for this division. Add batches first.
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Combined Class <span className="text-red-400">*</span>
                    </label>
                    <select
                      id="tr-form-combined-class"
                      value={formCombinedClassId}
                      onChange={(e) => handleCombinedClassChange(e.target.value ? Number(e.target.value) : '')}
                      className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-teal-500"
                    >
                      <option value="">Select Combined Class...</option>
                      {combinedClasses.map((cc) => (
                        <option key={cc.id} value={cc.id}>
                          {cc.code} — {cc.name}
                        </option>
                      ))}
                    </select>
                    {selectedCombinedClass && (
                      <div className="mt-2 p-2.5 bg-teal-500/5 rounded-lg border border-teal-500/20">
                        <div className="text-[10px] text-teal-400 font-semibold mb-1">Participating Divisions:</div>
                        <div className="flex flex-wrap gap-1">
                          {selectedCombinedClass.divisions?.map(d => (
                            <span key={d.id} className="text-[10px] bg-teal-500/10 text-teal-300 border border-teal-500/20 px-1.5 py-0.5 rounded">
                              {d.name}
                            </span>
                          ))}
                        </div>
                        {selectedCombinedClass.subject && (
                          <div className="text-[10px] text-gray-400 mt-1.5">
                            Subject locked to: <span className="text-teal-300 font-medium">{selectedCombinedClass.subject.code} — {selectedCombinedClass.subject.name}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Subject <span className="text-red-400">*</span>
                    {formTargetType === 'combinedClass' && selectedCombinedClass && (
                      <span className="ml-2 text-[10px] text-teal-400">(locked by Combined Class)</span>
                    )}
                  </label>
                  <select
                    id="tr-form-subject"
                    required
                    disabled={formTargetType === 'combinedClass' && !!selectedCombinedClass}
                    value={formSubjectId}
                    onChange={(e) => setFormSubjectId(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    <option value="">Select Subject...</option>
                    {subjects.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} — {s.name} ({s.department?.code ?? 'Dept'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Session Type <span className="text-red-400">*</span>
                  </label>
                  <select
                    id="tr-form-session-type"
                    required
                    value={formSessionTypeId}
                    onChange={(e) => setFormSessionTypeId(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Select Session Type...</option>
                    {sessionTypes.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.code} — {st.name} ({st.durationMinutes}m)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Assigned Faculty (Optional)
                  </label>
                  <select
                    id="tr-form-teacher"
                    value={formTeacherId}
                    onChange={(e) => setFormTeacherId(e.target.value ? Number(e.target.value) : '')}
                    className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="">Unassigned / Any Eligible Teacher</option>
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} {t.designation ? `(${t.designation})` : ''} {t.department?.code ? `— ${t.department.code}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Section 3: Delivery Parameters */}
              <div className="space-y-3 pt-2 border-t border-[#2a2e37]">
                <div className="text-xs font-semibold text-purple-400 uppercase tracking-wider">
                  3. Delivery Parameters
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Sessions Per Week <span className="text-red-400">*</span>
                    </label>
                    <input
                      id="tr-form-sessions-per-week"
                      type="number"
                      min="1"
                      max="40"
                      required
                      value={formSessionsPerWeek}
                      onChange={(e) => setFormSessionsPerWeek(Number(e.target.value))}
                      className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Duration Override (Optional)
                    </label>
                    <input
                      id="tr-form-duration-minutes"
                      type="number"
                      min="15"
                      max="480"
                      placeholder="Default from Session Type"
                      value={formDurationMinutes}
                      onChange={(e) => setFormDurationMinutes(e.target.value)}
                      className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>

                {/* Batch Required toggle — only for Division requirements */}
                {formTargetType === 'division' && (
                  <div className="flex items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => setFormBatchRequired((v) => !v)}
                      className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${
                        formBatchRequired ? 'bg-amber-600' : 'bg-gray-600'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 rounded-full bg-white shadow transform transition-transform mt-0.5 ${
                          formBatchRequired ? 'translate-x-4' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                    <span className="text-xs text-gray-300">
                      Batch Split Required — Division divided into Lab Batches
                    </span>
                  </div>
                )}
              </div>

              {/* Section 4: Resource Characteristics */}
              <div className="space-y-3 pt-2 border-t border-[#2a2e37]">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles size={14} /> 4. Resource & Room Characteristics
                  </div>
                  <label className="flex items-center gap-2 text-xs text-gray-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formHasResourceReq}
                      onChange={(e) => setFormHasResourceReq(e.target.checked)}
                      className="rounded bg-[#0f1115] border-[#2a2e37] text-blue-600 focus:ring-0"
                    />
                    Enable Room Spec
                  </label>
                </div>

                {formHasResourceReq && (
                  <div className="bg-[#0f1115] p-4 rounded-xl border border-[#2a2e37] space-y-3">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">
                          Resource Type
                        </label>
                        <select
                          id="tr-form-resource-type"
                          value={formResourceType}
                          onChange={(e) => setFormResourceType(e.target.value as ResourceType)}
                          className="w-full bg-[#16181d] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="CLASSROOM">Classroom</option>
                          <option value="LAB">Lab</option>
                          <option value="WORKSHOP">Workshop</option>
                          <option value="SEMINAR_ROOM">Seminar Room</option>
                          <option value="OTHER">Other</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-1">
                          Min Room Capacity
                        </label>
                        <input
                          id="tr-form-min-capacity"
                          type="number"
                          min="1"
                          placeholder="e.g. 60"
                          value={formMinCapacity}
                          onChange={(e) => setFormMinCapacity(e.target.value)}
                          className="w-full bg-[#16181d] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500 font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">
                        Required Capabilities (Comma-separated)
                      </label>
                      <input
                        id="tr-form-req-caps"
                        placeholder="e.g. Computers, High-speed Internet, Projector"
                        value={formReqCapabilities}
                        onChange={(e) => setFormReqCapabilities(e.target.value)}
                        className="w-full bg-[#16181d] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-400 mb-1">
                        Preferred Capabilities (Comma-separated)
                      </label>
                      <input
                        id="tr-form-pref-caps"
                        placeholder="e.g. AC, Smartboard"
                        value={formPrefCapabilities}
                        onChange={(e) => setFormPrefCapabilities(e.target.value)}
                        className="w-full bg-[#16181d] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Section 5: Notes */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">Notes</label>
                <input
                  id="tr-form-notes"
                  placeholder="Optional scheduling note..."
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full bg-[#0f1115] border border-[#2a2e37] rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-blue-500"
                />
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
                  id="btn-save-tr"
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors shadow-lg shadow-blue-600/20"
                >
                  {saving && <Loader2 size={13} className="animate-spin" />}
                  {editing ? 'Save Changes' : 'Create Requirement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
