import React from 'react';
import { Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DataProvider } from '../components/DataContext';
import { TeamView } from '../components/TeamView';
import { AppLayout } from '../components/AppLayout';

const TeamPage: React.FC = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <DataProvider>
      <AppLayout title="Nhóm" icon={<Users className="w-4 h-4" />}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <TeamView currentUser={user} />
        </div>
      </AppLayout>
    </DataProvider>
  );
};

export default TeamPage;
