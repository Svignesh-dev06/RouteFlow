import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import PortalSidebar from './PortalSidebar';
import PortalNavbar from './PortalNavbar';
import Breadcrumbs from '../common/Breadcrumbs';

export default function AppLayout({
  portalLabel,
  navItems,
  routeTitles,
  searchPlaceholder,
  onSearchSubmit,
  profilePath,
  settingsPath,
  mobileNav,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();

  // Scroll to top whenever the route changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  const resolvedTitle =
    routeTitles[pathname] ||
    Object.entries(routeTitles).find(([prefix]) => pathname.startsWith(prefix + '/'))?.[1] ||
    portalLabel;

  return (
    <div className={`app-layout portal-${pathname.split('/')[1] || 'app'}`}>
      <PortalSidebar
        portalLabel={portalLabel}
        navItems={navItems}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      <div className="main-content">
        <PortalNavbar
          title={resolvedTitle}
          searchPlaceholder={searchPlaceholder}
          onSearchSubmit={onSearchSubmit}
          profilePath={profilePath}
          settingsPath={settingsPath}
          onToggleSidebar={() => setSidebarOpen((o) => !o)}
        />
        <main className="page-body">
          <Breadcrumbs />
          {children || <Outlet />}
        </main>
        {mobileNav}
      </div>
    </div>
  );
}
