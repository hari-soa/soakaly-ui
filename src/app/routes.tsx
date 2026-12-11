import type { RouteObject } from 'react-router';
import { AppShell } from '../components/layout/app_shell';
import { HomePage } from '../pages/home/home_page';
import { NotFoundPage } from '../pages/not_found/not_found_page';

export const APP_ROUTES: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
