import React, { useState } from 'react';
import {
  Activity,
  CalendarDays,
  Droplets,
  Dumbbell,
  Flame,
  Home,
  Menu,
  Moon,
  Scale,
  Settings,
  Sun,
  TrendingUp,
  Utensils,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/fitness';
import { useApp } from '../context/AppContext';
import { formatTargetWeightLabel } from '../utils/calculations';
import { PWAInstallButton } from './PWAInstallButton';

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  hidden?: boolean;
}

export const ALL_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Home / Dashboard', shortLabel: 'Home', icon: Home },
  { id: 'nutrition', label: 'Nutrition & Calories', shortLabel: 'Nutrition', icon: Utensils },
  { id: 'water', label: 'Nutrition & Hydration', shortLabel: 'Water', icon: Droplets, hidden: true },
  { id: 'workout', label: 'Workout & Training', shortLabel: 'Workout', icon: Dumbbell },
  { id: 'activity', label: 'Steps & Activity', shortLabel: 'Steps', icon: Activity },
  { id: 'weight', label: 'Weight & Body', shortLabel: 'Body', icon: Scale },
  { id: 'progress', label: '6-Month Progress', shortLabel: 'Progress', icon: TrendingUp },
  { id: 'calendar', label: 'Calendar & History', shortLabel: 'Calendar', icon: CalendarDays },
  { id: 'settings', label: 'Settings & Backup', shortLabel: 'Settings', icon: Settings },
];

const PRIMARY_BOTTOM_IDS: NavSection[] = ['dashboard', 'nutrition', 'workout', 'progress'];

export const NavigationShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeSection,
    setActiveSection,
    data,
    resolvedDarkMode,
    updateProfile,
    selectedDate,
    setSelectedDate,
    isWorkoutActiveScreen,
    setIsWorkoutActiveScreen,
  } = useApp();
  const [moreOpen, setMoreOpen] = useState(false);

  const toggleQuickTheme = () => {
    const nextMode = resolvedDarkMode ? 'light' : 'dark';
    updateProfile({ themeMode: nextMode, darkMode: nextMode === 'dark' });
  };

  const currentItem = ALL_NAV_ITEMS.find((i) => i.id === activeSection) ?? ALL_NAV_ITEMS[0];

  const handleSelect = (id: NavSection) => {
    setActiveSection(id);
    setMoreOpen(false);
    if (id !== 'workout') {
      setIsWorkoutActiveScreen(false);
    }
  };

  if (isWorkoutActiveScreen) {
    return <main className="min-h-screen bg-[#FAF9F7] dark:bg-[#0F1115]">{children}</main>;
  }

  return (
    <div className="min-h-screen flex bg-[#FAF9F7] dark:bg-[#0F1115] text-[#18191B] dark:text-[#F3F4F6]">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#13161C] sticky top-0 h-screen">
        <div className="px-6 h-14 flex items-center border-b border-[#E6E3DD] dark:border-[#262A34]">
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            Forma
          </span>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {ALL_NAV_ITEMS.filter((i) => !i.hidden).map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#2E6F5E] text-white'
                    : 'text-[#525866] dark:text-[#A1A7B3] hover:bg-[#F5F3EF] dark:hover:bg-[#1C2029] hover:text-[#18191B] dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E6E3DD] dark:border-[#262A34] space-y-3">
          {data.activeWorkoutDraft && (
            <button
              type="button"
              onClick={() => {
                setActiveSection('workout');
                setIsWorkoutActiveScreen(true);
              }}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#C98A55] px-3 py-2.5 text-xs font-semibold text-white hover:opacity-90 transition-opacity"
            >
              <Flame className="w-3.5 h-3.5" />
              Resume Workout
            </button>
          )}
          <div className="flex items-center justify-between text-xs text-[#6B7280] dark:text-[#9CA3AF]">
            <span>{data.profile.heightCm} cm · Goal {formatTargetWeightLabel(data.profile)}</span>
            <button
              type="button"
              aria-label={resolvedDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleQuickTheme}
              className="p-2 rounded-lg hover:bg-[#F5F3EF] dark:hover:bg-[#1C2029]"
            >
              {resolvedDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Sticky Top Header (48px mobile / 56px desktop — keeps sticky surface well under 15% cap) */}
        <header className="sticky top-0 z-30 h-12 lg:h-14 bg-[#FAF9F7]/92 dark:bg-[#0F1115]/92 backdrop-blur-sm border-b border-[#E6E3DD] dark:border-[#262A34] px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display text-base font-bold tracking-tight whitespace-nowrap shrink-0">
              Forma
            </span>
            <span className="lg:hidden text-[#D1CEC7] dark:text-[#333844]" aria-hidden="true">/</span>
            <h1 className="text-sm lg:text-base font-semibold truncate">
              <span className="sm:hidden">{currentItem.shortLabel}</span>
              <span className="hidden sm:inline">{currentItem.label}</span>
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <label htmlFor="global-date-picker" className="sr-only">
              Active Date
            </label>
            <input
              id="global-date-picker"
              type="date"
              value={selectedDate}
              onChange={(e) => {
                if (e.target.value) setSelectedDate(e.target.value);
              }}
              className="rounded-xl border border-[#E6E3DD] dark:border-[#262A34] bg-white dark:bg-[#171A21] px-2.5 py-1 text-xs font-mono tabular-nums text-[#18191B] dark:text-[#F3F4F6]"
            />
            <div className="hidden sm:block">
              <PWAInstallButton variant="compact" />
            </div>
            <button
              type="button"
              aria-label={resolvedDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleQuickTheme}
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-[#525866] dark:text-[#A1A7B3]"
            >
              {resolvedDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Scrollable Content */}
        <main
          key={activeSection}
          className="flex-1 px-4 lg:px-8 py-6 pb-24 lg:pb-12 max-w-6xl w-full mx-auto forma-view-enter"
        >
          {children}
        </main>
      </div>

      {/* Fixed Bottom Navigation Bar (iPhone-first, 64px height) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#13161C]/95 backdrop-blur-md border-t border-[#E6E3DD] dark:border-[#262A34] pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {PRIMARY_BOTTOM_IDS.map((id) => {
            const item = ALL_NAV_ITEMS.find((n) => n.id === id)!;
            const Icon = item.icon;
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => handleSelect(id)}
                className={`flex flex-col items-center justify-center h-full min-h-[44px] px-1 transition-colors ${
                  active
                    ? 'text-[#2E6F5E] dark:text-[#4BA38B]'
                    : 'text-[#6B7280] dark:text-[#9CA3AF]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight mt-1 whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={`flex flex-col items-center justify-center h-full min-h-[44px] px-1 transition-colors ${
              !PRIMARY_BOTTOM_IDS.includes(activeSection)
                ? 'text-[#2E6F5E] dark:text-[#4BA38B]'
                : 'text-[#6B7280] dark:text-[#9CA3AF]'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[10px] font-medium tracking-tight mt-1 whitespace-nowrap">
              Menu
            </span>
          </button>
        </div>
      </nav>

      {/* Full Secondary Menu Drawer on Mobile */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-end">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="All sections menu"
            className="w-full rounded-t-3xl bg-white dark:bg-[#171A21] border-t border-[#E6E3DD] dark:border-[#262A34] p-5 pb-8 max-h-[82vh] overflow-y-auto"
          >
            <div className="w-10 h-1 bg-[#D6D3CD] dark:bg-[#333844] rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold">All Sections</h2>
              <button
                type="button"
                aria-label="Close menu"
                onClick={() => setMoreOpen(false)}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#6B7280]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 divide-y divide-[#E6E3DD] dark:divide-[#262A34]">
              {ALL_NAV_ITEMS.filter((i) => !i.hidden).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between py-3.5 px-2 min-h-[52px] text-left ${
                      active
                        ? 'text-[#2E6F5E] dark:text-[#4BA38B] font-semibold'
                        : 'text-[#18191B] dark:text-[#F3F4F6]'
                    }`}
                  >
                    <span className="flex items-center gap-3 text-sm">
                      <Icon className="w-5 h-5 shrink-0" />
                      {item.label}
                    </span>
                    {active && <span className="text-xs">Current</span>}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 pt-4 border-t border-[#E6E3DD] dark:border-[#262A34] flex items-center justify-between">
              <PWAInstallButton variant="full" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
