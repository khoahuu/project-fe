import axios from 'axios';

// Global axios interceptor để xử lý khi user-service không khả dụng
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    // Kiểm tra nếu là lỗi kết nối đến user-service (port 8081)
    if (
      (error.code === 'ECONNABORTED' || error.code === 'ERR_NETWORK' || !error.response) &&
      error.config?.url?.includes('8081')
    ) {
      console.error('User service is not available. Logging out...');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
      return Promise.reject(new Error('User service is not available'));
    }

    // Xử lý 401 như cũ
    if (error.response?.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/';
    }

    return Promise.reject(error);
  }
);

export default axios;
