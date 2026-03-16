import React from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { SignUpForm } from '../components/SignUpForm';
import { useAuth } from '../contexts/AuthContext';

const SignUpPage: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  if (isAuthenticated) {
    return <Navigate to="/mainpage" replace />;
  }

  const handleRegisterSuccess = () => {
    console.log('SignUpPage: Register success, navigating to /mainpage');
    navigate('/mainpage');
  };

  return (
    <SignUpForm
      onRegisterSuccess={handleRegisterSuccess}
      onBack={() => navigate('/startingpage')}
      onSwitchToSignIn={() => navigate('/signin')}
    />
  );
};

export default SignUpPage;