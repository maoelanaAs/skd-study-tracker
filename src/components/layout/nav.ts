import {
  BarChart3, BookOpenCheck, CalendarDays, ClipboardList, FileWarning, Layers, LayoutDashboard, ListChecks, Map, MoonStar, Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Tampil langsung di bilah bawah mobile. */
  pinned: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, pinned: true },
  { to: '/jadwal', label: 'Jadwal', icon: CalendarDays, pinned: true },
  { to: '/roadmap', label: 'Roadmap', icon: Map, pinned: false },
  { to: '/checklist', label: 'Checklist', icon: ListChecks, pinned: false },
  { to: '/drilling', label: 'Drilling', icon: BookOpenCheck, pinned: true },
  { to: '/tryout', label: 'Tryout', icon: ClipboardList, pinned: true },
  { to: '/error-log', label: 'Error Log', icon: FileWarning, pinned: false },
  { to: '/flashcard', label: 'Flashcard', icon: Layers, pinned: false },
  { to: '/tidur', label: 'Tidur', icon: MoonStar, pinned: false },
  { to: '/analitik', label: 'Analitik', icon: BarChart3, pinned: false },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings, pinned: false },
];
