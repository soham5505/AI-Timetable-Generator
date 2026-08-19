import { useEffect, useState, type FormEvent } from 'react';
import { Loader2, Plus, Pencil, Trash2, X, CheckSquare, Square, Building2 } from 'lucide-react';

import api from '../services/api';

type Building = { id: number; name: string; code: string };
type Zone = { id: number; name: string; buildingId: number; departmentId?: number };
type Program = { id: number; name: string; code: string };

type ClassroomRow = {
  id: number;
  name: string;
  building: string;
  buildingId?: number;
  zoneId?: number;
  capacity: number;
  isLabRoom: boolean;
  type: 'CLASSROOM' | 'LAB' | 'WORKSHOP' | 'SEMINAR_ROOM' | 'OTHER';
  isActive: boolean;
  capabilities: string[];
  buildingRef?: Building;
  zone?: Zone;
  preferredPrograms?: Program[];
  allowedPrograms?: Program[];
  restrictedPrograms?: Program[];
};

const COMMON_CAPABILITIES = [
  'Projector',
  'Computers',
  'Programming Environment',
  'Python/AI Tools',
  'Database Workstation',
  'Cybersecurity Testbed',
  'Electrical Equipment',
  'Mechanical Workshop Tools',
  'Chemical Fume Hood',
  'Smart Board',
];

export default function Classrooms() {
  const [rooms, setRooms] = useState<ClassroomRow[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<Partial<ClassroomRow> | null>(null);

  const [formName, setFormName] = useState('');
  const [formBuildingId, setFormBuildingId] = useState<number | ''>('');
  const [formZoneId, setFormZoneId] = useState<number | ''>('');
  const [formCapacity, setFormCapacity] = useState(60);
  const [formType, setFormType] = useState<ClassroomRow['type']>('CLASSROOM');
  const [formCapabilities, setFormCapabilities] = useState<string[]>([]);
  const [formPreferredProgramIds, setFormPreferredProgramIds] = useState<number[]>([]);
  const [formAllowedProgramIds, setFormAllowedProgramIds] = useState<number[]>([]);
  const [customCapability, setCustomCapability] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [rRes, bRes, zRes, pRes] = await Promise.all([
        api.list('classrooms'),
        api.list('buildings'),
        api.list('zones'),
        api.list('programs'),
      ]);
      setRooms(rRes.data.data ?? []);
      setBuildings(bRes.data.data ?? []);
      setZones(zRes.data.data ?? []);
      setPrograms(pRes.data.data ?? []);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to load classroom resources.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const beginCreate = () => {
    setEditing({});
    setFormName('');
    setFormBuildingId(buildings[0]?.id ?? '');
    setFormZoneId('');
    setFormCapacity(60);
    setFormType('CLASSROOM');
    setFormCapabilities([]);
    setFormPreferredProgramIds([]);
    setFormAllowedProgramIds([]);
    setError('');
    setNotice('');
  };

  const beginEdit = (row: ClassroomRow) => {
    setEditing(row);
    setFormName(row.name);
    setFormBuildingId(row.buildingId ?? '');
    setFormZoneId(row.zoneId ?? '');
    setFormCapacity(row.capacity);
    setFormType(row.type ?? (row.isLabRoom ? 'LAB' : 'CLASSROOM'));
    setFormCapabilities(row.capabilities ?? []);
    setFormPreferredProgramIds((row.preferredPrograms ?? []).map((p) => p.id));
    setFormAllowedProgramIds((row.allowedPrograms ?? []).map((p) => p.id));
    setError('');
    setNotice('');
  };

  const toggleCapability = (cap: string) => {
    setFormCapabilities((prev) =>
      prev.includes(cap) ? prev.filter((c) => c !== cap) : [...prev, cap]
    );
  };

  const addCustomCap = () => {
    if (customCapability.trim() && !formCapabilities.includes(customCapability.trim())) {
      setFormCapabilities([...formCapabilities, customCapability.trim()]);
      setCustomCapability('');
    }
  };

  const togglePreferredProgram = (id: number) => {
    setFormPreferredProgramIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const toggleAllowedProgram = (id: number) => {
    setFormAllowedProgramIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!formName.trim()) return setError('Room name is required.');
    if (!formBuildingId && !editing?.building) return setError('Building is required.');

    const selectedBuilding = buildings.find((b) => b.id === Number(formBuildingId));
    const payload = {
      name: formName.trim(),
      buildingId: formBuildingId ? Number(formBuildingId) : undefined,
      building: selectedBuilding?.name ?? editing?.building ?? '',
      zoneId: formZoneId ? Number(formZoneId) : undefined,
      capacity: Number(formCapacity),
      type: formType,
      isLabRoom: formType === 'LAB' || formType === 'WORKSHOP',
      capabilities: formCapabilities,
      preferredProgramIds: formPreferredProgramIds,
      allowedProgramIds: formAllowedProgramIds,
    };

    setSaving(true);
    try {
      if (editing?.id) {
        await api.update('classrooms', editing.id, payload);
        setNotice('Room updated successfully.');
      } else {
        await api.create('classrooms', payload);
        setNotice('Room created successfully.');
      }
      setEditing(null);
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Could not save room details.');
    } finally {
      setSaving(false);
    }
  }

  async function remove(row: ClassroomRow) {
    if (!window.confirm(`Delete ${row.name}? This action cannot be undone.`)) return;
    try {
      await api.remove('classrooms', row.id);
      setNotice('Room deleted.');
      await loadData();
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Could not delete room.');
    }
  }

  const filteredZones = zones.filter(
    (z) => !formBuildingId || z.buildingId === Number(formBuildingId)
  );

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 rounded-xl border border-[#2a2e37] bg-[#16181d] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Building2 className="text-blue-400" size={22} />
            Classrooms, Laboratories & Resources
          </h2>
          <p className="text-sm text-gray-400">
            Configure campus rooms, lab capabilities, building locations, and program eligibility policies.
          </p>
        </div>
        <button
          onClick={beginCreate}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500"
        >
          <Plus size={17} /> Add Room / Lab
        </button>
      </header>

      {error && (
        <p role="alert" className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </p>
      )}
      {notice && (
        <p className="rounded-lg border border-green-500/30 bg-green-500/10 p-3 text-sm text-green-300">
          {notice}
        </p>
      )}

      <div className="rounded-xl border border-[#2a2e37] bg-[#16181d]">
        {loading ? (
          <div className="grid place-items-center p-12">
            <Loader2 className="animate-spin text-blue-400" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#1e2128] text-gray-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Room Name</th>
                  <th className="px-5 py-3 font-medium">Building & Zone</th>
                  <th className="px-5 py-3 font-medium">Type</th>
                  <th className="px-5 py-3 font-medium">Capacity</th>
                  <th className="px-5 py-3 font-medium">Capabilities</th>
                  <th className="px-5 py-3 font-medium">Program Eligibility</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#2a2e37]">
                {rooms.map((room) => (
                  <tr key={room.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-4 font-semibold text-white">{room.name}</td>
                    <td className="px-5 py-4 text-gray-300">
                      <div>{room.buildingRef?.name ?? room.building}</div>
                      {room.zone && <div className="text-xs text-blue-400">Zone: {room.zone.name}</div>}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-md px-2 py-1 text-xs font-bold ${
                          room.type === 'LAB'
                            ? 'bg-purple-500/20 text-purple-300'
                            : room.type === 'WORKSHOP'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-blue-500/20 text-blue-300'
                        }`}
                      >
                        {room.type}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-medium text-gray-200">{room.capacity} students</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1 max-w-xs">
                        {(room.capabilities ?? []).map((cap) => (
                          <span key={cap} className="rounded bg-gray-800 px-1.5 py-0.5 text-xs text-gray-300">
                            {cap}
                          </span>
                        ))}
                        {(!room.capabilities || room.capabilities.length === 0) && (
                          <span className="text-xs text-gray-500">Standard</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-xs">
                      {room.preferredPrograms && room.preferredPrograms.length > 0 && (
                        <div className="text-green-400">
                          Pref: {room.preferredPrograms.map((p) => p.code).join(', ')}
                        </div>
                      )}
                      {room.allowedPrograms && room.allowedPrograms.length > 0 && (
                        <div className="text-gray-400">
                          Allow: {room.allowedPrograms.map((p) => p.code).join(', ')}
                        </div>
                      )}
                      {(!room.preferredPrograms?.length && !room.allowedPrograms?.length) && (
                        <span className="text-gray-500">Open to All</span>
                      )}
                    </td>
                    <td className="space-x-3 whitespace-nowrap px-5 py-4 text-right">
                      <button aria-label="Edit" onClick={() => beginEdit(room)} className="text-blue-400 hover:text-blue-300">
                        <Pencil size={17} />
                      </button>
                      <button aria-label="Delete" onClick={() => void remove(room)} className="text-red-400 hover:text-red-300">
                        <Trash2 size={17} />
                      </button>
                    </td>
                  </tr>
                ))}
                {rooms.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-gray-500">
                      No rooms found. Click "Add Room / Lab" to get started.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4">
          <form
            onSubmit={submit}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#343944] bg-[#16181d] p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-center justify-between border-b border-[#2a2e37] pb-3">
              <h3 className="text-lg font-bold text-white">
                {editing.id ? `Edit Room: ${editing.name}` : 'Add Room / Lab / Resource'}
              </h3>
              <button type="button" onClick={() => setEditing(null)} aria-label="Close">
                <X className="text-gray-400 hover:text-white" />
              </button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm text-gray-300">
                Room Name / Number *
                <input
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g. IT Room 1 or Computer Lab 3"
                  className="mt-1 w-full rounded-lg border border-[#343944] bg-[#0f1115] p-2.5 text-sm text-white outline-none focus:border-blue-500"
                />
              </label>

              <label className="block text-sm text-gray-300">
                Building *
                <select
                  value={formBuildingId}
                  onChange={(e) => {
                    const bid = Number(e.target.value);
                    setFormBuildingId(bid);
                    setFormZoneId('');
                  }}
                  className="mt-1 w-full rounded-lg border border-[#343944] bg-[#0f1115] p-2.5 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="">Select Building</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm text-gray-300">
                Zone / Area (Optional)
                <select
                  value={formZoneId}
                  onChange={(e) => setFormZoneId(e.target.value ? Number(e.target.value) : '')}
                  className="mt-1 w-full rounded-lg border border-[#343944] bg-[#0f1115] p-2.5 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="">Common / No Specific Zone</option>
                  {filteredZones.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm text-gray-300">
                Resource Type
                <select
                  value={formType}
                  onChange={(e) => setFormType(e.target.value as any)}
                  className="mt-1 w-full rounded-lg border border-[#343944] bg-[#0f1115] p-2.5 text-sm text-white outline-none focus:border-blue-500"
                >
                  <option value="CLASSROOM">Classroom</option>
                  <option value="LAB">Laboratory</option>
                  <option value="WORKSHOP">Workshop</option>
                  <option value="SEMINAR_ROOM">Seminar Room</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>

              <label className="block text-sm text-gray-300 sm:col-span-2">
                Room Capacity (Students) *
                <input
                  type="number"
                  min={1}
                  required
                  value={formCapacity}
                  onChange={(e) => setFormCapacity(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-[#343944] bg-[#0f1115] p-2.5 text-sm text-white outline-none focus:border-blue-500"
                />
              </label>
            </div>

            {/* Capabilities */}
            <div className="space-y-2 rounded-xl border border-[#2a2e37] bg-[#0f1115] p-4">
              <label className="block text-sm font-semibold text-white">Capabilities & Equipment Tags</label>
              <div className="flex flex-wrap gap-2 pt-1">
                {COMMON_CAPABILITIES.map((cap) => {
                  const selected = formCapabilities.includes(cap);
                  return (
                    <button
                      type="button"
                      key={cap}
                      onClick={() => toggleCapability(cap)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                        selected
                          ? 'bg-blue-600 text-white'
                          : 'bg-[#1e2128] text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      {selected ? <CheckSquare size={14} /> : <Square size={14} />}
                      {cap}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 pt-2">
                <input
                  type="text"
                  placeholder="Add custom capability (e.g. Fume Hood)..."
                  value={customCapability}
                  onChange={(e) => setCustomCapability(e.target.value)}
                  className="flex-1 rounded-lg border border-[#343944] bg-[#16181d] px-3 py-1.5 text-xs text-white outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={addCustomCap}
                  className="rounded-lg bg-gray-800 px-3 py-1.5 text-xs text-gray-200 hover:bg-gray-700"
                >
                  Add Tag
                </button>
              </div>
            </div>

            {/* Program Eligibility Policies */}
            <div className="space-y-3 rounded-xl border border-[#2a2e37] bg-[#0f1115] p-4">
              <h4 className="text-sm font-semibold text-white">Program Access & Eligibility Policies</h4>
              
              <div>
                <p className="text-xs text-gray-400 mb-1">Preferred Programs (Higher priority for scheduler):</p>
                <div className="flex flex-wrap gap-2">
                  {programs.map((p) => {
                    const isPref = formPreferredProgramIds.includes(p.id);
                    return (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => togglePreferredProgram(p.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          isPref ? 'bg-green-600 text-white' : 'bg-[#1e2128] text-gray-400 hover:text-gray-200'
                        }`}
                      >
                        {isPref ? <CheckSquare size={13} /> : <Square size={13} />}
                        {p.code}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs text-gray-400 mb-1">Allowed Programs (Can use if available):</p>
                <div className="flex flex-wrap gap-2">
                  {programs.map((p) => {
                    const isAllow = formAllowedProgramIds.includes(p.id);
                    return (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => toggleAllowedProgram(p.id)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          isAllow ? 'bg-blue-600 text-white' : 'bg-[#1e2128] text-gray-400 hover:text-gray-200'
                        }`}
                      >
                        {isAllow ? <CheckSquare size={13} /> : <Square size={13} />}
                        {p.code}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg px-4 py-2 text-sm text-gray-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                disabled={saving}
                className="inline-flex min-w-24 justify-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 hover:bg-blue-500"
              >
                {saving ? <Loader2 className="animate-spin" size={18} /> : 'Save Room'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
