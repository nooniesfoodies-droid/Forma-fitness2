import React from 'react';
import { ExerciseDetailModal } from './components/ExerciseDetailModal';
import { NavigationShell } from './components/Navigation';
import { OfflineIndicator } from './components/OfflineIndicator';
import { RecapStoriesModal } from './components/RecapStoriesModal';
import { AppProvider, useApp } from './context/AppContext';
import { ActivityView } from './views/ActivityView';
import { CalendarView } from './views/CalendarView';
import { DashboardView } from './views/DashboardView';
import { NutritionView } from './views/NutritionView';
import { ProgressView } from './views/ProgressView';
import { SettingsView } from './views/SettingsView';
import { WaterView } from './views/WaterView';
import { WeightMeasurementsView } from './views/WeightMeasurementsView';
import { WorkoutView } from './views/WorkoutView';

const ActiveSectionRouter: React.FC = () => {
  const { activeSection } = useApp();

  switch (activeSection) {
    case 'dashboard':
      return <DashboardView />;
    case 'nutrition':
      return <NutritionView />;
    case 'water':
      return <WaterView />;
    case 'workout':
      return <WorkoutView />;
    case 'activity':
      return <ActivityView />;
    case 'weight':
      return <WeightMeasurementsView />;
    case 'progress':
      return <ProgressView />;
    case 'calendar':
      return <CalendarView />;
    case 'settings':
      return <SettingsView />;
  }
};

export default function App() {
  return (
    <AppProvider>
      <OfflineIndicator />
      <NavigationShell>
        <ActiveSectionRouter />
      </NavigationShell>
      <RecapStoriesModal />
      <ExerciseDetailModal />
    </AppProvider>
  );
}
