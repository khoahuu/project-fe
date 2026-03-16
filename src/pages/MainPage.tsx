import React from 'react';
import { LayoutDashboard } from 'lucide-react';
import { Dashboard } from '../components/Dashboard';
import { DataProvider } from '../components/DataContext';
import { AppLayout } from '../components/AppLayout';

const MainPage: React.FC = () => {

  return (
    <DataProvider>
      <AppLayout title="Tổng quan" icon={<LayoutDashboard className="w-4 h-4" />}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Dashboard />
        </div>
      </AppLayout>
    </DataProvider>
  );
};

export default MainPage;