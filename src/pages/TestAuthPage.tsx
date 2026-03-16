import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { userService } from '../services/userService';

const TestAuthPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [message, setMessage] = useState('');

  const handleRegister = async () => {
    try {
      console.log('Calling register API...');
      const response = await userService.register({ fullName, email, password });
      console.log('Register response:', response);
      
      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify({
        id: response.userId,
        email: response.email,
        fullName: response.fullName
      }));
      
      setMessage('Đăng ký thành công!');
      console.log('Navigating to /mainpage...');
      setTimeout(() => navigate('/mainpage'), 1000);
    } catch (error: any) {
      console.error('Register error:', error);
      setMessage('Lỗi: ' + (error.response?.data?.error || error.message));
    }
  };

  const handleLogin = async () => {
    try {
      console.log('Calling login API...');
      const response = await userService.login({ email, password });
      console.log('Login response:', response);
      
      localStorage.setItem('token', response.token);
      localStorage.setItem('user', JSON.stringify({
        id: response.userId,
        email: response.email,
        fullName: response.fullName
      }));
      
      setMessage('Đăng nhập thành công!');
      console.log('Navigating to /mainpage...');
      setTimeout(() => navigate('/mainpage'), 1000);
    } catch (error: any) {
      console.error('Login error:', error);
      setMessage('Lỗi: ' + (error.response?.data?.error || error.message));
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '400px', margin: '0 auto' }}>
      <h1>Test Auth</h1>
      
      <div style={{ marginBottom: '20px' }}>
        <h2>Đăng ký</h2>
        <input
          type="text"
          placeholder="Họ tên"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          style={{ display: 'block', width: '100%', marginBottom: '10px', padding: '8px' }}
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ display: 'block', width: '100%', marginBottom: '10px', padding: '8px' }}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ display: 'block', width: '100%', marginBottom: '10px', padding: '8px' }}
        />
        <button onClick={handleRegister} style={{ padding: '10px 20px' }}>
          Đăng ký
        </button>
      </div>

      <div style={{ marginBottom: '20px' }}>
        <h2>Đăng nhập</h2>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ display: 'block', width: '100%', marginBottom: '10px', padding: '8px' }}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ display: 'block', width: '100%', marginBottom: '10px', padding: '8px' }}
        />
        <button onClick={handleLogin} style={{ padding: '10px 20px' }}>
          Đăng nhập
        </button>
      </div>

      {message && (
        <div style={{ padding: '10px', backgroundColor: '#f0f0f0', marginTop: '20px' }}>
          {message}
        </div>
      )}

      <div style={{ marginTop: '20px' }}>
        <button onClick={() => navigate('/startingpage')} style={{ padding: '10px 20px' }}>
          Quay lại
        </button>
      </div>
    </div>
  );
};

export default TestAuthPage;
