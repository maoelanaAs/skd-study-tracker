import { Component, lazy, Suspense, type ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingState } from '@/components/common/LoadingState';
import { ErrorState } from '@/components/common/ErrorState';

const DashboardPage = lazy(() => import('@/pages/DashboardPage'));
const SchedulePage = lazy(() => import('@/pages/SchedulePage'));
const RoadmapPage = lazy(() => import('@/pages/RoadmapPage'));
const ChecklistPage = lazy(() => import('@/pages/ChecklistPage'));
const DrillingPage = lazy(() => import('@/pages/DrillingPage'));
const TryoutPage = lazy(() => import('@/pages/TryoutPage'));
const ErrorLogPage = lazy(() => import('@/pages/ErrorLogPage'));
const FlashcardPage = lazy(() => import('@/pages/FlashcardPage'));
const SleepPage = lazy(() => import('@/pages/SleepPage'));
const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <ErrorState
          title="Halaman gagal dimuat"
          description="Muat ulang halaman. Jika masih gagal, periksa koneksi lalu coba lagi."
        />
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppShell>
      <Boundary>
        <Suspense fallback={<LoadingState />}>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/jadwal" element={<SchedulePage />} />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/checklist" element={<ChecklistPage />} />
            <Route path="/drilling" element={<DrillingPage />} />
            <Route path="/tryout" element={<TryoutPage />} />
            <Route path="/error-log" element={<ErrorLogPage />} />
            <Route path="/flashcard" element={<FlashcardPage />} />
            <Route path="/tidur" element={<SleepPage />} />
            <Route path="/analitik" element={<AnalyticsPage />} />
            <Route path="/pengaturan" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Boundary>
    </AppShell>
  );
}
