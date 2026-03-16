import React from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { LandingPage } from '../components/LandingPage';
import { useAuth } from '../contexts/AuthContext';

const StartingPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/mainpage" replace />;
  }

  return (
    <LandingPage
      onGetStarted={() => navigate('/signup')}
      onLogin={() => navigate('/signin')}
    />
  );
};

export default StartingPage;