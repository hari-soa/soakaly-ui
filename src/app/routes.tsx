import type { RouteObject } from 'react-router';
import { AppShell } from '../components/layout/app_shell';
import { HomePage } from '../pages/home/home_page';
import { NotFoundPage } from '../pages/not_found/not_found_page';
import { FollowListPage } from '../pages/follow_list/follow_list_page';
import { ProfilePage } from '../pages/profile/profile_page';
import { RecipeDetailPage } from '../pages/recipe_detail/recipe_detail_page';
import { RecipeImportPage } from '../pages/recipe_import/recipe_import_page';
import { RecipeEditorPage } from '../pages/recipe_editor/recipe_editor_page';
import { RegisterPage } from '../pages/register/register_page';
import { SearchPage } from '../pages/search/search_page';
import { SettingsPage } from '../pages/settings/settings_page';
import { SharedPage } from '../pages/shared/shared_page';
import { SharedRecipePage } from '../pages/shared_recipe/shared_recipe_page';
import { SignInPage } from '../pages/sign_in/sign_in_page';

export const APP_ROUTES: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'recipes/new', element: <RecipeEditorPage /> },
      { path: 'recipes/import', element: <RecipeImportPage /> },
      { path: 'recipes/:id', element: <RecipeDetailPage /> },
      { path: 'recipes/:id/edit', element: <RecipeEditorPage /> },
      { path: 'u/:username', element: <ProfilePage /> },
      { path: 'u/:username/:kind', element: <FollowListPage /> },
      { path: 'search', element: <SearchPage /> },
      { path: 'shared', element: <SharedPage /> },
      { path: 's/:token', element: <SharedRecipePage /> },
      { path: 'sign-in', element: <SignInPage /> },
      { path: 'register', element: <RegisterPage /> },
      { path: 'settings', element: <SettingsPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
