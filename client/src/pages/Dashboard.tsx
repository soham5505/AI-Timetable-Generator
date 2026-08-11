import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    LayoutDashboard,
    Users,
    BookOpen,
    Clock,
    CalendarCheck,
    Sparkles,
    Loader2,
    ArrowRight,
    GraduationCap,
    ClipboardList,
    CalendarDays,
    AlertTriangle,
    CheckCircle2,
} from 'lucide-react';
import api from '../services/api';

export default function Dashboard() {
    const [stats, setStats] = useState({
        teachers: 0,
        subjects: 0,
        assignments: 0,
        generatedSlots: 0,
        semesters: 0,
    });
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [genError, setGenError] = useState<string | null>(null);
    const [genSuccess, setGenSuccess] = useState<string | null>(null);

    const fetchStats = async () => {
        try {
            setLoading(true);
            const [teachers, subjects, assignments, timetables, semesters] = await Promise.all([
                api.getTeachers(),
                api.getSubjects(),
                api.getAssignments(),
                api.getTimetables(),
                api.list('semesters'),
            ]);

            setStats({
                teachers: teachers.data?.data?.length ?? teachers.data?.length ?? 0,
                subjects: subjects.data?.data?.length ?? subjects.data?.length ?? 0,
                assignments: assignments.data?.data?.length ?? assignments.data?.length ?? 0,
                generatedSlots: timetables.data?.data?.length ?? timetables.data?.length ?? 0,
                semesters: semesters.data?.data?.length ?? semesters.data?.length ?? 0,
            });
        } catch (error) {
            console.error('Failed to fetch dashboard stats', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStats();
    }, []);

    const handleGenerate = async () => {
        if (!confirm('This will clear the existing schedule and regenerate it using AI. Continue?')) return;
        try {
            setGenerating(true);
            setGenError(null);
            setGenSuccess(null);
            await api.generateTimetable(true);
            await fetchStats();
            setGenSuccess('AI Timetable generated successfully! View it in the Timetable page.');
            setTimeout(() => setGenSuccess(null), 8000);
        } catch (err: any) {
            setGenError(err.response?.data?.message || err.message || 'Failed to generate timetable.');
            setTimeout(() => setGenError(null), 8000);
        } finally {
            setGenerating(false);
        }
    };

    const statCards = [
        { label: 'Teachers', value: stats.teachers, icon: Users, color: 'blue', href: '/teachers' },
        { label: 'Subjects', value: stats.subjects, icon: BookOpen, color: 'purple', href: '/subjects' },
        { label: 'Semesters', value: stats.semesters, icon: GraduationCap, color: 'cyan', href: '/semesters' },
        { label: 'Assignments', value: stats.assignments, icon: ClipboardList, color: 'emerald', href: '/teaching-assignments' },
    ];

    const colorMap: Record<string, string> = {
        blue: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
        purple: 'text-purple-400 bg-purple-500/10 border-purple-500/20',
        cyan: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20',
        emerald: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    };

    const quickLinks = [
        { label: 'Manage Teachers', href: '/teachers', icon: Users },
        { label: 'Manage Subjects', href: '/subjects', icon: BookOpen },
        { label: 'Time Slots', href: '/time-slots', icon: Clock },
        { label: 'Teaching Assignments', href: '/teaching-assignments', icon: ClipboardList },
        { label: 'View Full Timetable', href: '/timetable', icon: CalendarDays },
    ];

    return (
        <div className="space-y-8">
            {/* Page Title */}
            <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20">
                    <LayoutDashboard className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-white">Dashboard</h2>
                    <p className="text-sm text-gray-400">Overview of your AI Timetable Generator</p>
                </div>
            </div>

            {/* Stats Grid */}
            {loading ? (
                <div className="animate-pulse grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {[1, 2, 3, 4].map(i => <div key={i} className="h-32 bg-[#16181d] rounded-xl border border-[#2a2e37]" />)}
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    {statCards.map(({ label, value, icon: Icon, color, href }) => (
                        <Link to={href} key={label} className="bento-card p-6 flex flex-col relative overflow-hidden group cursor-pointer">
                            <div className={`absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 group-hover:scale-110 transition-all ${colorMap[color].split(' ')[0]}`}>
                                <Icon size={64} />
                            </div>
                            <div className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-md w-fit border ${colorMap[color]}`}>
                                <Icon className="w-3 h-3" />
                                {label}
                            </div>
                            <p className="text-4xl font-bold text-white mt-3 z-10">{value}</p>
                            <p className="text-xs text-gray-500 mt-1 z-10">Click to manage →</p>
                        </Link>
                    ))}
                </div>
            )}

            {/* Schedule Status + Generate */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Status Card */}
                <div className="bento-card p-6 bg-gradient-to-br from-blue-950/50 to-[#16181d] border-blue-500/20 flex flex-col gap-4">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500/10 rounded-lg border border-blue-500/20">
                            <CalendarCheck className="w-5 h-5 text-blue-400" />
                        </div>
                        <h3 className="text-sm font-semibold text-gray-200">Schedule Status</h3>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className={`w-3 h-3 rounded-full ${stats.generatedSlots > 0 ? 'bg-green-400 shadow-[0_0_10px_3px_rgba(74,222,128,0.4)]' : 'bg-yellow-400 shadow-[0_0_10px_3px_rgba(250,204,21,0.4)]'}`} />
                        <span className="text-white font-bold text-lg">
                            {stats.generatedSlots > 0 ? `Active — ${stats.generatedSlots} slots` : 'Not Generated Yet'}
                        </span>
                    </div>
                    {stats.generatedSlots > 0 && (
                        <Link
                            to="/timetable"
                            className="text-sm text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors w-fit"
                        >
                            View full timetable <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    )}
                </div>

                {/* AI Generate Card */}
                <div className="bento-card p-6 lg:col-span-2 flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <Sparkles className="w-5 h-5 text-purple-400" />
                                <h3 className="text-base font-bold text-white">AI Timetable Generator</h3>
                            </div>
                            <p className="text-sm text-gray-400">
                                Uses Google OR-Tools to automatically solve all scheduling constraints — teacher conflicts, classroom clashes, and semester overlaps.
                            </p>
                        </div>
                        <button
                            onClick={handleGenerate}
                            disabled={generating}
                            className="shrink-0 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-all shadow-[0_0_20px_rgba(124,58,237,0.3)] hover:shadow-[0_0_25px_rgba(124,58,237,0.5)] flex items-center gap-2"
                        >
                            {generating ? <Loader2 className="animate-spin w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
                            {generating ? 'Generating…' : 'Auto-Generate'}
                        </button>
                    </div>

                    {/* Checklist */}
                    <div className="grid grid-cols-3 gap-2 text-xs text-gray-400">
                        {[
                            stats.assignments > 0 ? '✅ Assignments ready' : '⚠️ Add teaching assignments',
                            stats.teachers > 0 ? '✅ Teachers added' : '⚠️ Add teachers first',
                            stats.subjects > 0 ? '✅ Subjects configured' : '⚠️ Add subjects',
                        ].map((item, i) => (
                            <span key={i} className="bg-[#0f1115] px-3 py-2 rounded-lg border border-[#2a2e37]">{item}</span>
                        ))}
                    </div>

                    {/* Feedback */}
                    {genError && (
                        <div className="flex items-start gap-3 bg-red-500/10 border border-red-500/20 text-red-300 px-4 py-3 rounded-lg text-sm">
                            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                            <span>{genError}</span>
                        </div>
                    )}
                    {genSuccess && (
                        <div className="flex items-center gap-3 bg-green-500/10 border border-green-500/20 text-green-300 px-4 py-3 rounded-lg text-sm">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{genSuccess}</span>
                        </div>
                    )}
                </div>
            </div>

            {/* Quick Navigation */}
            <div>
                <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Quick Navigation</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {quickLinks.map(({ label, href, icon: Icon }) => (
                        <Link
                            key={label}
                            to={href}
                            className="bento-card p-4 flex flex-col items-center gap-2 text-center group hover:border-blue-500/50 transition-all cursor-pointer"
                        >
                            <Icon className="w-6 h-6 text-blue-400 group-hover:scale-110 transition-transform" />
                            <span className="text-xs text-gray-300 font-medium">{label}</span>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
