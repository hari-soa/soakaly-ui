import type { ComponentType, SVGProps } from 'react';
import { BookIcon, SearchIcon, ShareIcon, UserIcon } from '../icons/icons';

export interface NavItem {
  to: string;
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Recipes', icon: BookIcon, end: true },
  { to: '/search', label: 'Search', icon: SearchIcon },
  { to: '/shared', label: 'Shared', icon: ShareIcon },
  { to: '/settings', label: 'Profile', icon: UserIcon },
];

export const NEW_RECIPE_PATH = '/recipes/new';
