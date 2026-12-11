import type { RouteObject } from 'react-router';
import { AppShell } from '../components/layout/app_shell';
import { HomePage } from '../pages/home/home_page';
import { NotFoundPage } from '../pages/not_found/not_found_page';
import { RegisterPage } from '../pages/register/register_page';
import { SettingsPage } from '../pages/settings/settings_page';
import { SignInPage } from '../pages/sign_in/sign_in_page';

export const APP_ROUTES: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'sign-in', element: <SignInPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
