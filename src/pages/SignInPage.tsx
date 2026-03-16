import React from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { SignInForm } from '../components/SignInForm';
import { useAuth } from '../contexts/AuthContext';

const SignInPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/mainpage" replace />;
  }

  const handleLoginSuccess = () => {
    console.log('SignInPage: Login success, navigating to /mainpage');
    navigate('/mainpage');
  };

  return (
    <SignInForm
      onLoginSuccess={handleLoginSuccess}
      onBack={() => navigate('/startingpage')}
      onSwitchToSignUp={() => navigate('/signup')}
    />
  );
};

export default SignInPage;