import React from 'react';
import { CheckSquare } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DataProvider } from '../components/DataContext';
import { TasksView } from '../components/TasksView';
import { AppLayout } from '../components/AppLayout';

const TasksPage: React.FC = () => {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <DataProvider>
      <AppLayout title="Công việc" icon={<CheckSquare className="w-4 h-4" />}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <TasksView currentUser={user} />
        </div>
      </AppLayout>
    </DataProvider>
  );
};

export default TasksPage;
