import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, BookOpen, Users, RefreshCw, Library } from 'lucide-react';
import { clsx } from 'clsx';

import { AppRoutes } from '../../routes/AppRoutes';

const navigation = [
    { name: 'Dashboard', to: AppRoutes.HOME, icon: LayoutDashboard },
    { name: 'Books', to: AppRoutes.BOOKS, icon: BookOpen },
    { name: 'Members', to: AppRoutes.MEMBERS, icon: Users },
    { name: 'Circulation', to: AppRoutes.CIRCULATION, icon: RefreshCw },
];

export const Sidebar: React.FC = () => {
    return (
        <aside className="w-64 min-h-screen card rounded-none border-r border-slate-700/50">
            {/* Logo */}
            <div className="p-6 border-b border-slate-700/50">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-gradient-to-br from-primary-500 to-secondary-500 rounded-lg">
                        <Library className="w-6 h-6 text-white" />
                    </div>
                    <div>
                        <h1 className="text-xl font-bold text-gradient">Neighborhood Library</h1>
                    </div>
                </div>
            </div>

            {/* Navigation */}
            <nav className="p-4 space-y-2">
                {navigation.map((item) => (
                    <NavLink
                        key={item.name}
                        to={item.to}
                        className={({ isActive }) =>
                            clsx(
                                'flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200',
                                isActive
                                    ? 'bg-primary-600 text-white shadow-lg shadow-primary-600/50'
                                    : 'text-slate-400 hover:bg-slate-700/50 hover:text-white'
                            )
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <item.icon className={clsx('w-5 h-5', isActive && 'animate-pulse')} />
                                <span className="font-medium">{item.name}</span>
                            </>
                        )}
                    </NavLink>
                ))}
            </nav>

            {/* Footer */}
            <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-slate-700/50">
                <div className="text-xs text-slate-500 text-center">
                    <p>© 2026 Neighborhood Library</p>
                    <p className="mt-1">v1.0.0</p>
                </div>
            </div>
        </aside>
    );
};
