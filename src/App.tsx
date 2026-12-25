import React, { useState } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { BulkUpload } from './components/BulkUpload';
import { VideoLibrary } from './components/VideoLibrary';
import { VideoEditor } from './components/VideoEditor';
import { SmartScheduler } from './components/SmartScheduler';
import { ContentCalendar } from './components/ContentCalendar';
import { Analytics } from './components/Analytics';
import { SocialAccounts } from './components/SocialAccounts';
import { Settings } from './components/Settings';
import { AuthModal } from './components/AuthModal';

const AppContent: React.FC = () => {
  const { route } = useApp();
  const [authOpen, setAuthOpen] = useState(false);

  const renderPage = () => {
    switch (route) {
      case 'dashboard':
        return <Dashboard />;
      case 'upload':
        return <BulkUpload />;
      case 'library':
        return <VideoLibrary />;
      case 'editor':
        return <VideoEditor />;
      case 'scheduler':
        return <SmartScheduler />;
      case 'calendar':
        return <ContentCalendar />;
      case 'analytics':
        return <Analytics />;
      case 'accounts':
        return <SocialAccounts />;
      case 'settings':
        return <Settings />;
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
