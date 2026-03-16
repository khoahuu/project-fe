import React from 'react';
import { Calendar } from 'lucide-react';
import { DataProvider } from '../components/DataContext';
import { GanttView } from '../components/GanttView';
import { AppLayout } from '../components/AppLayout';

const CalendarPage: React.FC = () => {
  return (
    <DataProvider>
      <AppLayout title="Lịch trình" icon={<Calendar className="w-4 h-4" />}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <GanttView />
        </div>
      </AppLayout>
    </DataProvider>
  );
};

export default CalendarPage;
