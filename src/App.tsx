import React, { useState } from 'react';
import { EstateProvider, useEstate } from './context/EstateContext';
import { LoginScreen } from './components/LoginScreen';
import { AppLayout, NavTab } from './components/AppLayout';
import { DashboardPage } from './pages/DashboardPage';
import { ReportsDashboardPage } from './pages/ReportsDashboardPage';
import { DailyEntryPage } from './pages/DailyEntryPage';
import { LorryCollectionPage } from './pages/LorryCollectionPage';
import { WorkersPayrollPage } from './pages/WorkersPayrollPage';
import { ScrapAndExpensesPage } from './pages/ScrapAndExpensesPage';
import { SettingsPage } from './pages/SettingsPage';

const MainRouter: React.FC = () => {
  const { user, authLoading } = useEstate();
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50 text-emerald-900 font-bold">
        රැඳී සිටින්න... / Loading...
      </div>
    );
  }

  if (!user) {
    return <LoginScreen />;
  }

  return (
    <AppLayout activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === 'dashboard' && <DashboardPage onNavigate={setActiveTab} />}
      {activeTab === 'reports' && <ReportsDashboardPage />}
      {activeTab === 'daily' && <DailyEntryPage />}
      {activeTab === 'lorry' && <LorryCollectionPage />}
      {activeTab === 'workers' && <WorkersPayrollPage />}
      {activeTab === 'scrap_expenses' && <ScrapAndExpensesPage />}
      {activeTab === 'settings' && user.role === 'owner' && <SettingsPage />}
    </AppLayout>
  );
};

export function App() {
  return (
    <EstateProvider>
      <MainRouter />
    </EstateProvider>
  );
}

export default App;
