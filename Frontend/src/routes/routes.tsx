import type { RouteObject } from 'react-router-dom';
import { AppRoutes } from './AppRoutes';
import Dashboard from '../pages/Dashboard';
import Books from '../pages/Books';
import Members from '../pages/Members';
import Circulation from '../pages/Circulation';

export const routes: RouteObject[] = [
    {
        path: AppRoutes.HOME,
        element: <Dashboard />,
    },
    {
        path: AppRoutes.BOOKS,
        element: <Books />,
    },
    {
        path: AppRoutes.MEMBERS,
        element: <Members />,
    },
    {
        path: AppRoutes.CIRCULATION,
        element: <Circulation />,
    },
];
