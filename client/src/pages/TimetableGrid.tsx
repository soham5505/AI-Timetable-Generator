import { useState, useEffect } from 'react';
import { CalendarDays, Sparkles, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { DndContext, useDraggable, useDroppable } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import api from '../services/api';
import clsx from 'clsx'; // Make sure clsx is imported, which was requested in styling dependencies earlier

// Draggable Class Component
function DraggableClass({ entry }: { entry: any }) {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: `entry-${entry.id}`,
        data: entry,
    });

    const style = transform ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
        zIndex: 50,
    } : undefined;

    return (
        <div
            ref={setNodeRef}
            {...listeners}
            {...attributes}
            style={style}
            className={clsx(
                "bg-blue-900/20 border border-blue-500/30 rounded-md p-3 mb-2 transition-colors group relative cursor-grab active:cursor-grabbing",
                isDragging ? "opacity-50 ring-2 ring-blue-400" : "hover:border-blue-400"
            )}
        >
            <p className="font-bold text-blue-100 text-sm whitespace-nowrap overflow-hidden text-ellipsis">{entry.subject?.name}</p>
            <p className="text-blue-300/80 text-xs mt-1 whitespace-nowrap overflow-hidden text-ellipsis">{entry.teacher?.name}</p>
            <p className="text-gray-400 text-xs mt-1 bg-black/20 inline-block px-1.5 py-0.5 rounded whitespace-nowrap overflow-hidden text-ellipsis">{entry.classroom?.name}</p>
        </div>
    );
}

// Droppable Cell Component
function DroppableCell({ slot, generatedEntries, dayTimeId }: { slot: any, generatedEntries: any[], dayTimeId: string }) {
    const { isOver, setNodeRef } = useDroppable({
        id: slot ? `slot-${slot.id}` : `empty-slot-${dayTimeId}`,
        data: slot,
        disabled: !slot
    });

    return (
        <div
            ref={setNodeRef}
            className={clsx(
                "bg-[#16181d] p-2 min-h-[120px] transition-colors relative border-b border-r last:border-r-0 border-[#2a2e37]",
                isOver && slot && "bg-blue-900/10 ring-2 ring-inset ring-blue-500/50"
            )}
        >
            {generatedEntries.map((entry, idx) => (
                <DraggableClass key={entry.id || idx} entry={entry} />
            ))}

            {slot && (
                <div className={clsx(
                    "absolute inset-0 flex items-center justify-center text-gray-600 border-2 border-dashed border-transparent transition-all pointer-events-none rounded",
                    (generatedEntries.length === 0 && !isOver) && "hover:border-[#2a2e37]",
                    isOver && "border-blue-500/50 bg-blue-500/5"
                )}>
                    {generatedEntries.length === 0 && <span className="opacity-0 group-hover:opacity-100">+ Drop</span>}
                </div>
            )}
        </div>
    );
}

export default function TimetableGrid() {
    const [slots, setSlots] = useState<any[]>([]);
    const [timetables, setTimetables] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [error, setError] = useState<{ message: string, conflicts?: any[] } | null>(null);
    const [successMsg, setSuccessMsg] = useState<string | null>(null);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [slotsRes, timetablesRes] = await Promise.all([
                api.getTimeSlots(),
                api.getTimetables()
            ]);
            setSlots(slotsRes.data?.data || slotsRes.data || []);
            setTimetables(timetablesRes.data?.data || timetablesRes.data || []);
            setError(null);
        } catch (err) {
            console.error(err);
            setError({ message: "Failed to load timetable data." });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleGenerate = async () => {
        if (!confirm("This will overwrite the current schedule. Are you sure?")) return;

        try {
            setGenerating(true);
            setError(null);
            setSuccessMsg(null);
            await api.generateTimetable(true);
            await fetchData(); // Refresh data
            setSuccessMsg("AI Schedule Generated Successfully!");
            setTimeout(() => setSuccessMsg(null), 5000);
        } catch (err: any) {
            console.error(err);
            setError({ message: err.response?.data?.message || err.message || "Failed to generate schedule." });
        } finally {
            setGenerating(false);
        }
    };

    const handleDragStart = () => {
        setError(null); // Clear errors on grab
        setSuccessMsg(null);
    };

    const handleDragEnd = async (event: DragEndEvent) => {
        const { active, over } = event;

        if (!over || !active) return; // Dropped outside

        const entryId = Number(String(active.id).replace('entry-', ''));
        const newSlotId = Number(String(over.id).replace('slot-', ''));

        const entry = timetables.find(t => t.id === entryId);

        if (!entry || entry.timeSlotId === newSlotId) return; // Didn't actually move

        // Optimistic UI updates
        const oldTimetables = [...timetables];
        setTimetables(prev => prev.map(t => t.id === entryId ? { ...t, timeSlotId: newSlotId } : t));

        try {
            // Backend call
            await api.moveTimetable(entryId, newSlotId);
            setSuccessMsg("Timetable manually updated");
            setTimeout(() => setSuccessMsg(null), 3000);
        } catch (err: any) {
            console.error("Move error:", err);
            // Revert on error
            setTimetables(oldTimetables);

            const errData = err.response?.data;
            if (errData?.error === "SCHEDULE_CONFLICT") {
                // Mock AI representation!
                setError({
                    message: "AI Analysis: " + errData.message,
                    conflicts: errData.conflicts
                });
            } else {
                setError({ message: "Failed to move class. " + err.message });
            }
        }
    };

    // Group slots by day for the grid columns
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

    return (
        <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
            <div className="space-y-6 h-full flex flex-col">
                <div className="flex justify-between items-center bg-[#16181d] p-4 rounded-xl border border-[#2a2e37]">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 rounded-lg">
                            <CalendarDays className="text-blue-500" />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-white">Timetable Master Grid</h2>
                            <p className="text-sm text-gray-400">Drag and drop to adjust, or use AI generation.</p>
                        </div>
                    </div>

                    <button
                        onClick={handleGenerate}
                        disabled={generating}
                        className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-all shadow-[0_0_15px_rgba(37,99,235,0.3)] hover:shadow-[0_0_20px_rgba(37,99,235,0.5)] flex items-center gap-2"
                    >
                        {generating ? <Loader2 className="animate-spin w-4 h-4" /> : <Sparkles className="w-4 h-4 text-blue-200" />}
                        {generating ? 'Generating...' : 'Auto-Generate (AI)'}
                    </button>
                </div>

                {/* AI Conflict Notification Box */}
                {error && (
                    <div className="bg-[#241318] border border-red-500/30 px-5 py-4 rounded-xl flex items-start gap-4 shadow-lg animate-in fade-in slide-in-from-top-2">
                        <div className="bg-red-500/20 p-2 rounded-lg mt-0.5">
                            <AlertTriangle className="w-5 h-5 text-red-500" />
                        </div>
                        <div>
                            <h3 className="text-red-400 font-bold mb-1 text-sm tracking-wide uppercase">AI Constraint Alert (Conflict Detected)</h3>
                            <p className="text-gray-200 text-sm">{error.message}</p>
                            {error.conflicts && error.conflicts.length > 0 && (
                                <div className="mt-2 text-xs text-gray-400 flex flex-wrap gap-2">
                                    {error.conflicts.map((c: any, i: number) => (
                                        <span key={i} className="bg-red-500/10 border border-red-500/20 px-2 py-1 rounded">
                                            {c.type}: {c.teacherName || c.classroomName || c.semesterName}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Success Toast */}
                {successMsg && !error && (
                    <div className="bg-green-500/10 border border-green-500/20 text-green-400 px-4 py-3 rounded-xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 transition-all">
                        <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                        <p className="text-sm font-medium">{successMsg}</p>
                    </div>
                )}

                <div className="flex-1 bg-[#16181d] rounded-xl border border-[#2a2e37] overflow-hidden flex flex-col">
                    {loading ? (
                        <div className="flex-1 flex items-center justify-center">
                            <Loader2 className="w-8 h-8 text-blue-500 animate-spin" />
                        </div>
                    ) : slots.length === 0 ? (
                        <div className="flex-1 flex flex-col items-center justify-center text-gray-500">
                            <CalendarDays className="w-12 h-12 mb-4 opacity-50" />
                            <p>No time slots configured.</p>
                            <p className="text-sm">Please set up time slots first.</p>
                        </div>
                    ) : (
                        <div className="flex-1 overflow-auto p-4 custom-scrollbar">
                            <div className="min-w-[800px] border border-[#2a2e37] rounded-lg overflow-hidden grid" style={{ gridTemplateColumns: `auto repeat(${days.length}, 1fr)` }}>
                                {/* Header */}
                                <div className="bg-[#1e2128] p-4 text-center font-bold text-gray-400 border-b border-r border-[#2a2e37] sticky top-0 z-10 w-32">Time</div>
                                {days.map(day => (
                                    <div key={day} className="bg-[#1e2128] p-4 text-center font-bold text-gray-300 border-b border-r last:border-r-0 border-[#2a2e37] sticky top-0 z-10">
                                        {day}
                                    </div>
                                ))}

                                {/* Rows */}
                                {Array.from(new Set(slots.map(s => `${s.startTime} - ${s.endTime}`))).sort().map(timeLabel => {
                                    return (
                                        <div className="contents" key={timeLabel}>
                                            {/* Time Column */}
                                            <div className="bg-[#16181d] p-4 text-center font-medium text-gray-400 border-b border-r border-[#2a2e37] flex items-center justify-center w-32">
                                                {timeLabel}
                                            </div>

                                            {/* Day Cells */}
                                            {days.map(day => {
                                                const slot = slots.find(s => s.day === day && `${s.startTime} - ${s.endTime}` === timeLabel);
                                                const generatedEntries = slot ? timetables.filter(t => t.timeSlotId === slot.id) : [];

                                                return (
                                                    <DroppableCell key={`${day}-${timeLabel}`} dayTimeId={`${day}-${timeLabel}`} slot={slot} generatedEntries={generatedEntries} />
                                                )
                                            })}
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </DndContext>
    );
}
