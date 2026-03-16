import { Avatar, AvatarFallback } from './ui/avatar';

interface UserAvatarProps {
  user: {
    name?: string;
    fullName?: string;
    avatarUrl?: string;
  };
  className?: string;
  fallbackClassName?: string;
}

export function UserAvatar({ user, className = "w-10 h-10", fallbackClassName = "bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-600 text-white" }: UserAvatarProps) {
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
    <Avatar className={className}>
      {user.avatarUrl ? (
        <img src={user.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
      ) : (
        <AvatarFallback className={fallbackClassName}>
          {getInitials(user.name || user.fullName || 'User')}
        </AvatarFallback>
      )}
    </Avatar>
  );
}
