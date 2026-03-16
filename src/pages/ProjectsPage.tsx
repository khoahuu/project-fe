import React from 'react';
import { FolderKanban } from 'lucide-react';
import { DataProvider } from '../components/DataContext';
import { ProjectsView } from '../components/ProjectsView';
import { AppLayout } from '../components/AppLayout';

const ProjectsPage: React.FC = () => {
  return (
    <DataProvider>
      <AppLayout title="Dự án" icon={<FolderKanban className="w-4 h-4" />}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <ProjectsView />
        </div>
      </AppLayout>
    </DataProvider>
  );
};

export default ProjectsPage;
