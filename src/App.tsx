import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { VideosWorkspace } from './components/VideosWorkspace';
import { VideoEditor } from './components/VideoEditor';
import { ScheduleCalendar } from './components/ScheduleCalendar';
import { SettingsHub } from './components/SettingsHub';
import { AuthModal } from './components/AuthModal';

const AppContent: React.FC = () => {
  const { route } = useApp();
  const [authOpen, setAuthOpen] = useState(false);

  const renderPage = () => {
    switch (route) {
      case 'dashboard':
        return <Dashboard />;
      case 'videos':
        return <VideosWorkspace />;
      case 'editor':
        return <VideoEditor />;
      case 'schedule':
        return <ScheduleCalendar />;
      case 'settings':
        return <SettingsHub />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout onOpenAuth={() => setAuthOpen(true)}>
      {renderPage()}
      <AuthModal open={authOpen} onClose={() => setAuthOpen(false)} />
    </Layout>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}

export default App;
