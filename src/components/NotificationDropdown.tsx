import React, { useEffect, useRef } from 'react';
import { useNotifications } from '../hooks/useNotifications';
import { Notification } from '../services/notificationService';

interface NotificationDropdownProps {
  userId: number;
  onClose: () => void;
}

const NotificationDropdown: React.FC<NotificationDropdownProps> = ({ userId, onClose }) => {
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { notifications, loading, markAsRead, deleteNotification } = useNotifications(userId);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleNotificationClick = (notification: Notification) => {
    if (!notification.read) {
      markAsRead(notification.id);
    }
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return `${days}d ago`;
  };

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50"
    >
      <div className="p-4 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Thông báo</h3>
      </div>

      <div className="max-h-96 overflow-y-auto">
        {notifications.length > 0 && (
          <div className="p-2 border-b border-gray-200 flex justify-end">
            <button
              onClick={() => {
                notifications.filter(n => !n.read).forEach(n => markAsRead(n.id));
              }}
              className="text-xs text-blue-600 hover:text-blue-800"
            >
              Đánh dấu tất cả đã đọc
            </button>
          </div>
        )}
        {loading ? (
          <div className="p-4 text-center text-gray-500">Đang tải...</div>
        ) : notifications.length === 0 ? (
          <div className="p-4 text-center text-gray-500">Không có thông báo nào</div>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification.id}
              className={`p-4 border-b border-gray-100 hover:bg-gray-50 cursor-pointer ${
                !notification.read ? 'bg-blue-50' : ''
              }`}
              onClick={() => handleNotificationClick(notification)}
            >
              <div className="flex justify-between items-start">
                <div className="flex-1">
                  <h4 className={`text-sm font-medium ${!notification.read ? 'text-gray-900' : 'text-gray-700'}`}>
                    {notification.title}
                  </h4>
                  <p className="text-sm text-gray-600 mt-1">{notification.content}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <p className="text-xs text-gray-400">
                      {formatTime(notification.createdAt)}
                    </p>
                    {notification.status === 'SENT' && (
                      <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded">Mới</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center ml-2">
                  {!notification.read && (
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteNotification(notification.id);
                    }}
                    className="ml-2 text-gray-400 hover:text-red-500"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path
                        fillRule="evenodd"
                        d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default NotificationDropdown;