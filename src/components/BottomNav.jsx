import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  Home, 
  Users, 
  Calendar, 
  FileText, 
  User
} from 'lucide-react';
import { getStoredUser } from '../utils/storage';

const BottomNav = () => {
  const user = getStoredUser();
  const role = (user?.role || '').toLowerCase();
  const isAdmin = role === 'admin';
  const basePath = isAdmin ? '/admin' : '/attendance';

  const navItems = [
    ...(isAdmin ? [{ name: 'Dashboard', icon: Home, path: `${basePath}` }] : []),
    { name: 'Attendance', icon: Calendar, path: isAdmin ? `${basePath}/attendance` : `${basePath}` },
    ...(isAdmin ? [
      { name: 'Employees', icon: Users, path: `${basePath}/employees` },
      { name: 'Reports', icon: FileText, path: `${basePath}/reports` }
    ] : []),
    { name: 'Settings', icon: User, path: `${basePath}/profile` }
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 mx-auto lg:hidden px-4 pb-3 pt-2">
      <div className="mx-auto max-w-[520px] rounded-[28px] border border-white/80 bg-white/90 px-2 py-2 shadow-[0_-20px_40px_-22px_rgba(15,23,42,0.35)] backdrop-blur-xl">
        <div className="flex items-stretch justify-around">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => `
                group flex min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-[20px] py-2.5 transition-all duration-200
                ${isActive ? 'shadow-sm' : 'text-slate-400'}
              `}
            >
              {({ isActive }) => (
                <>
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-2xl transition-all"
                    style={
                      isActive
                        ? {
                            background: 'rgb(var(--color-primary))',
                            color: '#ffffff',
                            boxShadow: '0 10px 18px -10px rgba(var(--color-primary), 0.45)',
                          }
                        : { background: 'transparent' }
                    }
                  >
                    <item.icon size={18} className={isActive ? 'stroke-[2.4px]' : 'stroke-[2px]'} />
                  </div>
                  <span
                    className="text-[10px] font-semibold tracking-tight"
                    style={isActive ? { color: 'rgb(var(--color-primary-hover))' } : undefined}
                  >
                    {item.name}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </div>
    </nav>
  );
};

export default BottomNav;
