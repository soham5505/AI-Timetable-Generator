import { useEffect, useState } from 'react';
import { Building2, Layers, DoorOpen, Loader2, Cpu, Wrench, GraduationCap, Filter } from 'lucide-react';
import api from '../services/api';

type Building = {
  id: number;
  name: string;
  code: string;
  description?: string;
  zones: Zone[];
  rooms: Room[];
};

type Zone = {
  id: number;
  name: string;
  code?: string;
  buildingId: number;
  department?: { id: number; name: string; code: string };
  rooms: Room[];
};

type Room = {
  id: number;
  name: string;
  building: string;
  buildingId?: number;
  zoneId?: number;
  capacity: number;
  isLabRoom: boolean;
  type: 'CLASSROOM' | 'LAB' | 'WORKSHOP' | 'SEMINAR_ROOM' | 'OTHER';
  capabilities: string[];
  preferredPrograms?: Array<{ code: string }>;
  allowedPrograms?: Array<{ code: string }>;
};

export default function CampusMap() {
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [bRes, zRes, rRes] = await Promise.all([
        api.list('buildings'),
        api.list('zones'),
        api.list('classrooms'),
      ]);
      const rawBuildings: Building[] = bRes.data.data ?? [];
      const rawZones: Zone[] = zRes.data.data ?? [];
      const rawRooms: Room[] = rRes.data.data ?? [];

      // Assemble hierarchy
      const assembled = rawBuildings.map((b) => {
        const bZones = rawZones.filter((z) => z.buildingId === b.id);
        const bRooms = rawRooms.filter((r) => r.buildingId === b.id);
        return {
          ...b,
          zones: bZones.map((z) => ({
            ...z,
            rooms: rawRooms.filter((r) => r.zoneId === z.id),
          })),
          rooms: bRooms,
        };
      });

      setBuildings(assembled);
    } catch (err: any) {
      setError(err.response?.data?.message ?? 'Failed to load campus map.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  return (
    <section className="space-y-6">
      <header className="flex flex-col gap-4 rounded-xl border border-[#2a2e37] bg-[#16181d] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Building2 className="text-blue-400" size={24} />
            Visual Campus Infrastructure Map
          </h2>
          <p className="text-sm text-gray-400">
            Interactive campus layout rendering Buildings → Zones → Classrooms, Laboratories & Workshops.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-gray-400" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="rounded-lg border border-[#343944] bg-[#0f1115] px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
          >
            <option value="ALL">All Types</option>
            <option value="CLASSROOM">Classrooms</option>
            <option value="LAB">Laboratories</option>
            <option value="WORKSHOP">Workshops</option>
          </select>
        </div>
      </header>

      {error && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {loading ? (
        <div className="grid place-items-center p-16">
          <Loader2 className="animate-spin text-blue-400" size={32} />
        </div>
      ) : buildings.length === 0 ? (
        <div className="rounded-xl border border-[#2a2e37] bg-[#16181d] p-12 text-center text-gray-400">
          No buildings registered. Add buildings under Infrastructure → Buildings to populate the Campus Map.
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3 sm:grid-cols-1">
          {buildings.map((b) => {
            const allRoomsInBuilding = b.rooms.filter(
              (r) => typeFilter === 'ALL' || r.type === typeFilter
            );
            const unzonedRooms = allRoomsInBuilding.filter((r) => !r.zoneId);

            return (
              <div
                key={b.id}
                className="flex flex-col rounded-2xl border border-[#2a2e37] bg-[#16181d] shadow-xl overflow-hidden"
              >
                {/* Building Header */}
                <div className="border-b border-[#2a2e37] bg-[#1e2128] p-4 flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Building2 className="text-blue-400" size={20} />
                      {b.name}
                    </h3>
                    {b.description && <p className="text-xs text-gray-400">{b.description}</p>}
                  </div>
                  <span className="rounded-md bg-blue-600/20 px-2.5 py-1 text-xs font-bold text-blue-400">
                    {b.code}
                  </span>
                </div>

                {/* Building Body */}
                <div className="p-4 space-y-4 flex-1">
                  {/* Zones */}
                  {b.zones.map((zone) => {
                    const zRooms = zone.rooms.filter(
                      (r) => typeFilter === 'ALL' || r.type === typeFilter
                    );

                    return (
                      <div
                        key={zone.id}
                        className="rounded-xl border border-[#2a2e37] bg-[#0f1115] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between border-b border-[#2a2e37]/60 pb-2">
                          <span className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5">
                            <Layers size={14} />
                            {zone.name}
                          </span>
                          {zone.department && (
                            <span className="text-[10px] text-gray-400 bg-gray-800 px-1.5 py-0.5 rounded">
                              Dept: {zone.department.code}
                            </span>
                          )}
                        </div>

                        <div className="grid gap-2">
                          {zRooms.map((r) => (
                            <RoomCard key={r.id} room={r} />
                          ))}
                          {zRooms.length === 0 && (
                            <p className="text-xs text-gray-500 italic">No rooms in this zone.</p>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Unzoned Rooms */}
                  {unzonedRooms.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                        Common / Unzoned Rooms
                      </p>
                      <div className="grid gap-2">
                        {unzonedRooms.map((r) => (
                          <RoomCard key={r.id} room={r} />
                        ))}
                      </div>
                    </div>
                  )}

                  {b.zones.length === 0 && unzonedRooms.length === 0 && (
                    <p className="text-xs text-gray-500 text-center py-6">
                      No rooms assigned to this building.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function RoomCard({ room }: { room: Room }) {
  return (
    <div className="rounded-lg border border-[#2a2e37] bg-[#16181d] p-2.5 transition hover:border-blue-500/50">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-bold text-white flex items-center gap-1.5">
          {room.type === 'LAB' ? (
            <Cpu className="text-purple-400" size={14} />
          ) : room.type === 'WORKSHOP' ? (
            <Wrench className="text-amber-400" size={14} />
          ) : (
            <DoorOpen className="text-blue-400" size={14} />
          )}
          {room.name}
        </span>
        <span className="text-[11px] font-semibold text-gray-300 bg-gray-800 px-2 py-0.5 rounded-full">
          Cap: {room.capacity}
        </span>
      </div>

      {room.capabilities && room.capabilities.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-1.5">
          {room.capabilities.map((c) => (
            <span key={c} className="rounded bg-blue-950/60 text-blue-300 px-1.5 py-0.5 text-[10px]">
              {c}
            </span>
          ))}
        </div>
      )}

      {room.preferredPrograms && room.preferredPrograms.length > 0 && (
        <div className="text-[10px] text-green-400 mt-1 flex items-center gap-1">
          <GraduationCap size={12} />
          Pref: {room.preferredPrograms.map((p) => p.code).join(', ')}
        </div>
      )}
    </div>
  );
}
