import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { BottomNav } from '@/components/layout/BottomNav';
import { useAppData } from '@/context/AppDataContext';
import { ExamPage } from '@/pages/ExamPage';
import { HomePage } from '@/pages/HomePage';
import { MissionsPage } from '@/pages/MissionsPage';
import { QuizPage } from '@/pages/QuizPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { StudyPage } from '@/pages/StudyPage';
import { TalkPage } from '@/pages/TalkPage';
import { UnknownPage } from '@/pages/UnknownPage';

export function App() {
  const { ready, error } = useAppData();

  return (
    <HashRouter>
      <div className="app">
        <main className="page">
          {error && (
            <p className="banner" role="alert">
              ⚠ {error}
            </p>
          )}
          {ready ? (
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/study" element={<StudyPage />} />
              <Route path="/missions" element={<MissionsPage />} />
              <Route path="/unknown" element={<UnknownPage />} />
              <Route path="/quiz" element={<QuizPage />} />
              <Route path="/exam" element={<ExamPage />} />
              <Route path="/talk" element={<TalkPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          ) : (
            <p className="muted center">불러오는 중…</p>
          )}
        </main>
        <BottomNav />
      </div>
    </HashRouter>
  );
}
