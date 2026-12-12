import { NavLink, Outlet } from 'react-router';
import { InstallButton } from '../../features/install/install_button';
import { OfflineBanner } from '../../features/offline/offline_banner';
import { useRecipeSync } from '../../features/recipes/use_recipe_sync';
import { PlusIcon } from '../icons/icons';
import {
  BRAND,
  BRAND_HAND,
  BRAND_LOGO,
  DESKTOP_LINK,
  DESKTOP_LINK_ACTIVE,
  DESKTOP_NAV,
  MAIN,
  NEW_BUTTON_DESKTOP,
  SHELL,
  TAB_BAR,
  TAB_LINK,
  TAB_LINK_ACTIVE,
  TAB_LIST,
  TAB_NEW_BUTTON,
  TAB_NEW_WRAPPER,
  TOP_BAR,
  TOP_BAR_INNER,
} from './app_shell_styles';
import { NAV_ITEMS, NEW_RECIPE_PATH } from './nav_items';

const MIDDLE_INDEX = 2;

export const AppShell = () => {
  useRecipeSync();
  const leftItems = NAV_ITEMS.slice(0, MIDDLE_INDEX);
  const rightItems = NAV_ITEMS.slice(MIDDLE_INDEX);

  return (
    <div className={SHELL}>
      <OfflineBanner />
      <header className={TOP_BAR}>
        <div className={TOP_BAR_INNER}>
          <NavLink to="/" className={BRAND} aria-label="Soakaly home">
            <img src="/icons/logo.png" alt="" className={BRAND_LOGO} />
            <span>Soakaly</span>
            <span className={BRAND_HAND}>recipes</span>
          </NavLink>
          <nav className={DESKTOP_NAV} aria-label="Main">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => `${DESKTOP_LINK} ${isActive ? DESKTOP_LINK_ACTIVE : ''}`}>
                <Icon className="size-5" />
                {label}
              </NavLink>
            ))}
          </nav>
          <InstallButton />
          <NavLink to={NEW_RECIPE_PATH} className={NEW_BUTTON_DESKTOP}>
            <PlusIcon className="size-5" />
            New recipe
          </NavLink>
        </div>
      </header>

      <main className={MAIN}>
        <Outlet />
      </main>

      <nav className={TAB_BAR} aria-label="Main tabs">
        <div className={TAB_LIST}>
          {leftItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `${TAB_LINK} ${isActive ? TAB_LINK_ACTIVE : ''}`}>
              <Icon className="size-6" />
              {label}
            </NavLink>
          ))}
          <div className={TAB_NEW_WRAPPER}>
            <NavLink to={NEW_RECIPE_PATH} className={TAB_NEW_BUTTON} aria-label="New recipe">
              <PlusIcon className="size-7" />
            </NavLink>
          </div>
          {rightItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={({ isActive }) => `${TAB_LINK} ${isActive ? TAB_LINK_ACTIVE : ''}`}>
              <Icon className="size-6" />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
};
