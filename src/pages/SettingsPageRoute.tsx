import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Header } from '../components/Header';
import { Footer } from '../components/Footer';
import { SettingsPage } from '../components/SettingsPage';
import { DataProvider } from '../components/DataContext';
import { ChatBot } from '../components/ChatBot';
import axios from 'axios';
import { toast } from 'sonner';

const API_URL = 'http://localhost:8081/api/users';

const SettingsPageRoute = () => {
  const { user, logout, updateUser } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/startingpage');
  };

  const handleUpdateUser = (userData: any) => {
    const updatedUser = {
      id: user!.id,
      email: user!.email,
      fullName: userData.name,
      phone: userData.phone || ''
    };
    updateUser(updatedUser);
  };

  if (!user) {
    navigate('/startingpage');
    return null;
  }

  const mappedUser = {
    id: user.id,
    email: user.email,
    name: user.fullName,
    fullName: user.fullName,
    phone: (user as any).phone || '',
  };

  return (
    <DataProvider>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Header
          user={mappedUser}
          onNavigateToSettings={() => navigate('/mainpage/settings')}
          onLogout={handleLogout}
        />
        <main className="flex-1">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <SettingsPage user={mappedUser} onUpdateUser={handleUpdateUser} />
          </div>
        </main>
        <Footer />
        <ChatBot />
      </div>
    </DataProvider>
  );
};

export default SettingsPageRoute;
