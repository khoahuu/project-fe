import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu';
import { UserAvatar } from './UserAvatar';
import { Badge } from './ui/badge';
import { LayoutDashboard, Settings, LogOut, HelpCircle, Menu, X } from 'lucide-react';
import { Button } from './ui/button';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { SidebarTrigger } from './ui/sidebar';
import type { UserData } from './AuthPage';

interface HeaderProps {
  user: UserData;
  onNavigateToSettings?: () => void;
  onLogout: () => void;
  showSidebarTrigger?: boolean;
}

export function Header({ user, onNavigateToSettings, onLogout, showSidebarTrigger = false }: HeaderProps) {
  const navigate = useNavigate();
  const [showMobileMenu, setShowMobileMenu] = useState(false);

  const getInitials = (name: string) => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <header className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 border-b border-purple-700 sticky top-0 z-50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            {showSidebarTrigger && <SidebarTrigger className="md:flex" />}
            <button onClick={() => navigate('/mainpage')} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg border border-white/30">
                <LayoutDashboard className="w-6 h-6 text-white" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-white text-xl font-bold">TaskFlow</h1>
                <p className="text-xs text-white/80">Quản lý dự án</p>
              </div>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-4">
            <div className="text-right mr-2">
              <p className="text-sm text-white font-medium">{user.name || user.fullName || 'User'}</p>
              <p className="text-xs text-white/80">{user.company || ''}</p>
            </div>

            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20" onClick={() => onNavigateToSettings ? onNavigateToSettings() : navigate('/mainpage/settings')}>
              <Settings className="w-5 h-5" />
            </Button>

            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20">
              <HelpCircle className="w-5 h-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 hover:bg-white/20 rounded-lg p-1.5 transition-colors border border-white/30">
                  <UserAvatar user={user as any} className="w-9 h-9" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <div className="px-2 py-2">
                  <p className="text-sm">{user.name || user.fullName || 'User'}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                  {user.role && (
                    <Badge variant="secondary" className="mt-1 text-xs">
                      {user.role}
                    </Badge>
                  )}
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem>
                  <HelpCircle className="w-4 h-4 mr-2" />
                  Trung tâm trợ giúp
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={onLogout} className="text-red-600">
                  <LogOut className="w-4 h-4 mr-2" />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="md:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setShowMobileMenu(!showMobileMenu)}
            >
              {showMobileMenu ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </Button>
          </div>
        </div>

        {showMobileMenu && (
          <div className="md:hidden border-t border-gray-200 py-4">
            <div className="space-y-3">
              <div className="flex items-center gap-3 px-3 py-2">
                <UserAvatar user={user as any} className="w-12 h-12" />
                <div>
                  <p className="text-sm">{user.name || user.fullName || 'User'}</p>
                  <p className="text-xs text-gray-500">{user.email}</p>
                </div>
              </div>
              <div className="border-t border-gray-200 pt-3 space-y-1">
                <Button
                  variant="ghost"
                  className="w-full justify-start"
                  onClick={() => {
                    setShowMobileMenu(false);
                    onNavigateToSettings && onNavigateToSettings();
                  }}
                >
                  <Settings className="w-4 h-4 mr-2" />
                  Cài đặt
                </Button>
                <Button variant="ghost" className="w-full justify-start">
                  <HelpCircle className="w-4 h-4 mr-2" />
                  Trợ giúp
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start text-red-600"
                  onClick={() => {
                    setShowMobileMenu(false);
                    onLogout();
                  }}
                >
                  <LogOut className="w-4 h-4 mr-2" />
                  Đăng xuất
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
