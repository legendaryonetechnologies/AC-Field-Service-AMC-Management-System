import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { RoleId } from '@/config/roles';

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  theme: ThemeMode;
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  activeRoleId: RoleId;
  activeBranchId: string; // 'ALL' or branch UUID
  activeZoneId: string; // 'ALL' or zone UUID
  commandPaletteOpen: boolean;
  dateRangeDays: number;
  setTheme: (theme: ThemeMode) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileMenuOpen: (open: boolean) => void;
  setActiveRoleId: (roleId: RoleId) => void;
  setActiveBranchId: (branchId: string) => void;
  setActiveZoneId: (zoneId: string) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  setDateRangeDays: (days: number) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      activeRoleId: 'admin',
      activeBranchId: 'ALL',
      activeZoneId: 'ALL',
      commandPaletteOpen: false,
      dateRangeDays: 30,
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      setActiveRoleId: (activeRoleId) => set({ activeRoleId }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId, activeZoneId: 'ALL' }),
      setActiveZoneId: (activeZoneId) => set({ activeZoneId }),
      setCommandPaletteOpen: (commandPaletteOpen) => set({ commandPaletteOpen }),
      setDateRangeDays: (dateRangeDays) => set({ dateRangeDays }),
    }),
    {
      name: 'leo-climatecare-ui-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        activeRoleId: state.activeRoleId,
        activeBranchId: state.activeBranchId,
        dateRangeDays: state.dateRangeDays,
      }),
    }
  )
);
