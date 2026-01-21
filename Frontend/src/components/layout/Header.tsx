import React from 'react';
import { Bell, User } from 'lucide-react';
import { useLocation } from 'react-router-dom';

import { AppRoutes } from '../../routes/AppRoutes';

const routeTitles: Record<string, string> = {
    [AppRoutes.HOME]: 'Dashboard',
    [AppRoutes.BOOKS]: 'Books Management',
    [AppRoutes.MEMBERS]: 'Members Management',
    [AppRoutes.CIRCULATION]: 'Circulation Management',
};

export const Header: React.FC = () => {
    const location = useLocation();
    const title = routeTitles[location.pathname] || 'Library Management';

    return (
        <header className="card rounded-none border-b border-slate-700/50 px-8 py-4">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-white">{title}</h2>
                    <p className="text-sm text-slate-400 mt-1">
                        Welcome back! Here's what's happening today.
                    </p>
                </div>
            </div>
        </header>
    );
};
