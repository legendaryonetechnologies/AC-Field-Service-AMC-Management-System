import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  X,
  Building2,
  Shield,
  ClipboardPlus,
  FileSignature,
  AirVent,
  UserPlus,
} from 'lucide-react';
import { db } from '@/database/db';
import { NAVIGATION_SECTIONS } from '@/config/navigation';
import { BRAND } from '@/config/brand';
import { ROLE_LIST, ROLES, hasPermission, type RoleId } from '@/config/roles';
import { useAppStore } from '@/stores/useAppStore';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { DeveloperCredit } from '@/components/branding/DeveloperCredit';
import { CommandPalette } from '@/components/navigation/CommandPalette';
import { cn } from '@/utils/cn';

export function AppShell() {
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileMenuOpen,
    setMobileMenuOpen,
    activeRoleId,
    setActiveRoleId,
    activeBranchId,
    setActiveBranchId,
    setCommandPaletteOpen,
  } = useAppStore();
  const [quickOpen, setQuickOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const unreadCount = useLiveQuery(() => db.notifications.filter((n) => !n.read).count(), []) || 0;

  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark =
        theme === 'dark' ||
        (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      root.classList.toggle('dark', dark);
    };
    apply();
  }, [theme]);

  useEffect(() => {
    setMobileMenuOpen(false);
    setQuickOpen(false);
  }, [location.pathname, setMobileMenuOpen]);

  const currentRole = ROLES[activeRoleId];
  const currentBreadcrumb = (() => {
    for (const sec of NAVIGATION_SECTIONS) {
      const found = sec.items.find(
        (i) => i.path === location.pathname || (i.path !== '/' && location.pathname.startsWith(i.path))
      );
      if (found) return { section: sec.title, label: found.label };
    }
    return { section: 'OVERVIEW', label: 'Workspace' };
  })();

  const renderSidebarNav = (collapsed: boolean) => (
    <div className="flex flex-col h-full">
      <div
        className={cn(
          'h-16 flex items-center border-b border-sidebar-border shrink-0 px-3',
          collapsed ? 'justify-center' : 'justify-between'
        )}
      >
        <BrandLogo size={collapsed ? 'sm' : 'md'} showText={!collapsed} inverted />
        {!collapsed && (
          <button
            onClick={toggleSidebar}
            className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-sidebar-muted hover:text-white hover:bg-sidebar-active transition-colors"
            title="Collapse sidebar"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>

      {collapsed && (
        <div className="hidden lg:flex justify-center py-2 border-b border-sidebar-border">
          <button
            onClick={toggleSidebar}
            className="h-7 w-7 flex items-center justify-center rounded-md text-sidebar-muted hover:text-white hover:bg-sidebar-active transition-colors"
            title="Expand sidebar"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-4">
        {NAVIGATION_SECTIONS.map((section) => {
          const visibleItems = section.items.filter(
            (item) => !item.requiredPermission || hasPermission(activeRoleId, item.requiredPermission)
          );
          if (visibleItems.length === 0) return null;
          return (
            <div key={section.title} className="space-y-0.5">
              {!collapsed && (
                <div className="px-2.5 pb-1 text-[10px] font-semibold tracking-wider text-sidebar-muted uppercase">
                  {section.title}
                </div>
              )}
              {visibleItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === '/'}
                    title={collapsed ? item.label : undefined}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors duration-150',
                        collapsed && 'justify-center px-0',
                        isActive
                          ? 'bg-sidebar-active text-white shadow-sm'
                          : 'text-sidebar-foreground/85 hover:bg-sidebar-active/60 hover:text-white'
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      <div className={cn('p-3 border-t border-sidebar-border shrink-0', collapsed && 'text-center px-1')}>
        {collapsed ? (
          <a
            href={BRAND.companyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[10px] font-bold text-[#70DDF2]"
            title="Powered by Legendary One"
          >
            LO
          </a>
        ) : (
          <DeveloperCredit inverted />
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex flex-col fixed inset-y-0 left-0 z-30 bg-sidebar border-r border-sidebar-border transition-all duration-200 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[264px]'
        )}
      >
        {renderSidebarNav(sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0D1924]/70" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-[264px] max-w-[85vw] h-full bg-sidebar flex flex-col shadow-elevated">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-4 right-3 h-8 w-8 flex items-center justify-center rounded-md text-sidebar-foreground hover:bg-sidebar-active"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarNav(false)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div
        className={cn(
          'flex-1 flex flex-col min-w-0 transition-all duration-200',
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[264px]'
        )}
      >
        {/* Top Demo Banner */}
        <div className="bg-secondary text-secondary-foreground text-[11px] px-4 py-1 flex items-center justify-between gap-2 no-print">
          <span className="truncate font-medium">
            {BRAND.demoBanner}
          </span>
          <span className="hidden sm:inline shrink-0 text-[#70DDF2] font-mono">
            Role: {currentRole.shortLabel}
          </span>
        </div>

        {/* Sticky Header */}
        <header className="sticky top-0 z-20 h-14 bg-card/95 backdrop-blur border-b border-border px-3 sm:px-5 flex items-center justify-between gap-2 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden h-9 w-9 flex items-center justify-center rounded-md hover:bg-surface-secondary text-foreground"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-muted-foreground min-w-0">
              <span className="uppercase tracking-wider text-[10px] font-semibold">{currentBreadcrumb.section}</span>
              <span>/</span>
              <span className="text-foreground font-semibold truncate">{currentBreadcrumb.label}</span>
            </div>
            <div className="sm:hidden font-display font-bold text-sm truncate">{BRAND.shortName}</div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Global Search Trigger */}
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="h-8 px-2.5 rounded-md border border-border bg-surface-secondary/50 hover:bg-surface-secondary text-xs text-muted-foreground flex items-center gap-2 transition-colors"
              title="Search (Ctrl+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search...</span>
              <kbd className="hidden xl:inline-block rounded border border-border px-1 text-[10px] font-mono">
                Ctrl K
              </kbd>
            </button>

            {/* Branch Selector */}
            <div className="hidden md:flex items-center gap-1 border border-border rounded-md bg-card px-2 h-8">
              <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
              <select
                value={activeBranchId}
                onChange={(e) => setActiveBranchId(e.target.value)}
                aria-label="Select branch"
                className="bg-transparent text-xs font-medium text-foreground outline-none max-w-[140px]"
              >
                <option value="ALL">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.city} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Role Switcher */}
            <div className="hidden sm:flex items-center gap-1 border border-border rounded-md bg-card px-2 h-8">
              <Shield className="h-3.5 w-3.5 text-accent shrink-0" />
              <select
                value={activeRoleId}
                onChange={(e) => setActiveRoleId(e.target.value as RoleId)}
                aria-label="Switch demo role"
                className="bg-transparent text-xs font-medium text-foreground outline-none max-w-[130px]"
              >
                {ROLE_LIST.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Quick Create Menu */}
            <div className="relative">
              <button
                onClick={() => setQuickOpen((v) => !v)}
                className="h-8 px-2.5 rounded-md bg-primary text-primary-foreground hover:bg-primary-hover text-xs font-medium flex items-center gap-1 transition-colors"
                title="Quick Create"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden md:inline">New</span>
              </button>
              {quickOpen && (
                <div
                  className="absolute right-0 mt-1.5 w-52 panel-card shadow-elevated p-1.5 z-40"
                  onMouseLeave={() => setQuickOpen(false)}
                >
                  <button
                    onClick={() => navigate('/service-requests')}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs rounded hover:bg-surface-secondary text-left"
                  >
                    <ClipboardPlus className="h-3.5 w-3.5 text-primary" /> New Service Request
                  </button>
                  <button
                    onClick={() => navigate('/customers')}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs rounded hover:bg-surface-secondary text-left"
                  >
                    <UserPlus className="h-3.5 w-3.5 text-primary" /> Add Customer
                  </button>
                  <button
                    onClick={() => navigate('/equipment')}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs rounded hover:bg-surface-secondary text-left"
                  >
                    <AirVent className="h-3.5 w-3.5 text-primary" /> Register AC Equipment
                  </button>
                  <button
                    onClick={() => navigate('/amc/contracts')}
                    className="w-full flex items-center gap-2 px-2.5 py-2 text-xs rounded hover:bg-surface-secondary text-left"
                  >
                    <FileSignature className="h-3.5 w-3.5 text-accent" /> Create AMC Contract
                  </button>
                </div>
              )}
            </div>

            {/* Notifications */}
            <button
              onClick={() => navigate('/notifications')}
              className="relative h-8 w-8 rounded-md hover:bg-surface-secondary flex items-center justify-center text-foreground transition-colors"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-[#C54A4A] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className="h-8 w-8 rounded-md hover:bg-surface-secondary flex items-center justify-center text-foreground transition-colors"
              aria-label="Toggle theme"
              title="Toggle light/dark theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 max-w-[1600px] w-full mx-auto">
          <Outlet />
        </main>

        {/* Footer */}
        <footer className="border-t border-border px-4 py-3 text-xs text-muted-foreground flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-card/50 no-print">
          <span>{BRAND.fullName} — {BRAND.tagline}</span>
          <DeveloperCredit />
        </footer>
      </div>

      <CommandPalette />
    </div>
  );
}
