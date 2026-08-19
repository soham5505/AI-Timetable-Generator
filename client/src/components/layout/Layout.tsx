import { Outlet, Link, useLocation } from 'react-router-dom';
import { CalendarDays, LayoutDashboard, Users, BookOpen, Building2, DoorOpen, GraduationCap, Clock3, ClipboardList, LogOut, Calendar, Layers, Layers3, GitFork, Boxes, Map, Clock, Coffee, Network } from 'lucide-react';

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { useAuth } from '../../auth/AuthContext';

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function Sidebar() {
    const location = useLocation();
    const { user, logout } = useAuth();

    const mainLinks = [
        { name: 'Dashboard', href: '/', icon: LayoutDashboard },
        { name: 'Timetable', href: '/timetable', icon: CalendarDays },
        { name: 'Faculty', href: '/teachers', icon: Users },
        { name: 'Subjects', href: '/subjects', icon: BookOpen },
        { name: 'Departments', href: '/departments', icon: Building2 },
        { name: 'Semesters', href: '/semesters', icon: GraduationCap },
        { name: 'Time Slots', href: '/time-slots', icon: Clock3 },
        { name: 'Assignments', href: '/teaching-assignments', icon: ClipboardList },
    ];

    const academicSetupLinks = [
        { name: 'Academic Years', href: '/academic-years', icon: Calendar },
        { name: 'Programs', href: '/programs', icon: Layers },
        { name: 'Academic Levels', href: '/academic-levels', icon: Layers3 },
        { name: 'Divisions', href: '/divisions', icon: GitFork },
        { name: 'Batches', href: '/batches', icon: Boxes },
    ];

    const infrastructureLinks = [
        { name: 'Buildings', href: '/buildings', icon: Building2 },
        { name: 'Zones', href: '/zones', icon: Layers },
        { name: 'Rooms & Labs', href: '/classrooms', icon: DoorOpen },
        { name: 'Campus Map', href: '/campus-map', icon: Map },
    ];

    const scheduleSetupLinks = [
        { name: 'Schedule Profiles', href: '/schedule-profiles', icon: Clock },
        { name: 'Time Periods', href: '/time-periods', icon: Clock3 },
        { name: 'Breaks', href: '/breaks', icon: Coffee },
        { name: 'Session Types', href: '/session-types', icon: BookOpen },
        { name: 'Teaching Requirements', href: '/teaching-requirements', icon: ClipboardList },
        { name: 'Combined Classes', href: '/combined-classes', icon: Network },
    ];

    return (
        <div className="w-64 border-r border-[#2a2e37] bg-[#16181d] h-full flex flex-col pt-6 overflow-y-auto">
            <div className="px-6 mb-6">
                <h1 className="text-xl font-bold bg-gradient-to-r from-blue-400 to-purple-500 bg-clip-text text-transparent flex items-center gap-2">
                    <CalendarDays className="text-blue-500 w-6 h-6" />
                    AI Timetable
                </h1>
            </div>
            <nav className="flex-1 px-4 space-y-6">
                <div className="space-y-1">
                    {mainLinks.map((link) => {
                        const Icon = link.icon;
                        const isActive = location.pathname === link.href;
                        return (
                            <Link
                                key={link.name}
                                to={link.href}
                                className={cn(
                                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                                    isActive
                                        ? 'bg-blue-600/10 text-blue-400'
                                        : 'text-gray-400 hover:bg-[#1e2128] hover:text-gray-200'
                                )}
                            >
                                <Icon className={cn('w-4 h-4', isActive ? 'text-blue-400' : 'text-gray-400')} />
                                {link.name}
                            </Link>
                        );
                    })}
                </div>

                <div>
                    <p className="px-3 text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">Academic Setup</p>
                    <div className="space-y-1">
                        {academicSetupLinks.map((link) => {
                            const Icon = link.icon;
                            const isActive = location.pathname === link.href;
                            return (
                                <Link
                                    key={link.name}
                                    to={link.href}
                                    className={cn(
                                        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                                        isActive
                                            ? 'bg-blue-600/10 text-blue-400'
                                            : 'text-gray-400 hover:bg-[#1e2128] hover:text-gray-200'
                                    )}
                                >
                                    <Icon className={cn('w-4 h-4', isActive ? 'text-blue-400' : 'text-gray-400')} />
                                    {link.name}
                                </Link>
                            );
                        })}
                    </div>
                </div>

                <div>
                    <p className="px-3 text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">Infrastructure</p>
                    <div className="space-y-1">
                        {infrastructureLinks.map((link) => {
                            const Icon = link.icon;
                            const isActive = location.pathname === link.href;
                            return (
                                <Link
                                    key={link.name}
                                    to={link.href}
                                    className={cn(
                                        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                                        isActive
                                            ? 'bg-blue-600/10 text-blue-400'
                                            : 'text-gray-400 hover:bg-[#1e2128] hover:text-gray-200'
                                    )}
                                >
                                    <Icon className={cn('w-4 h-4', isActive ? 'text-blue-400' : 'text-gray-400')} />
                                    {link.name}
                                </Link>
                            );
                        })}
                    </div>
                </div>

                <div>
                    <p className="px-3 text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">Schedule Setup</p>
                    <div className="space-y-1">
                        {scheduleSetupLinks.map((link) => {
                            const Icon = link.icon;
                            const isActive = location.pathname === link.href;
                            return (
                                <Link
                                    key={link.name}
                                    to={link.href}
                                    className={cn(
                                        'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                                        isActive
                                            ? 'bg-blue-600/10 text-blue-400'
                                            : 'text-gray-400 hover:bg-[#1e2128] hover:text-gray-200'
                                    )}
                                >
                                    <Icon className={cn('w-4 h-4', isActive ? 'text-blue-400' : 'text-gray-400')} />
                                    {link.name}
                                </Link>
                            );
                        })}
                    </div>
                </div>
            </nav>

            <div className="px-6 pb-6 mt-auto">
                <div className="flex items-center gap-3 bg-[#0f1115] p-3 rounded-xl border border-[#2a2e37]">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-500 to-blue-500 flex items-center justify-center text-white font-bold text-xs">
                        A
                    </div>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{user?.name}</p>
                        <p className="text-xs text-gray-500">{user?.role === 'ADMIN' ? 'Administrator' : 'Viewer'}</p>
                    </div>
                    <button onClick={logout} title="Sign out" className="text-gray-400 hover:text-white"><LogOut size={16} /></button>
                </div>
            </div>
        </div>
    );
}

export function Layout() {
    return (
        <div className="flex h-screen bg-[#0f1115] overflow-hidden text-slate-100">
            <Sidebar />
            <main className="flex-1 overflow-y-auto">
                <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 h-full">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}
