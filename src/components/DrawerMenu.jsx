import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Calendar, 
  Users, 
  X,
  Database,
  FileText,
  Settings,
  
  LogOut,
  Building,
  Building2,
} from 'lucide-react';
import { clearStoredAuth, getStoredUser } from '../utils/storage';

const DrawerMenu = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const user = getStoredUser();
  const role = (user?.role || '').toLowerCase();
  const isAdmin = role === 'admin';
  const basePath = isAdmin ? '/admin' : '/attendance';

  const handleLogout = () => {
    clearStoredAuth();
    sessionStorage.clear();
    navigate('/login');
    onClose?.();
  };

  const menuItems = [
    ...(isAdmin ? [{ name: 'Dashboard', icon: LayoutDashboard, path: `${basePath}` }] : []),
    { name: 'Attendance', icon: Calendar, path: isAdmin ? `${basePath}/attendance` : `${basePath}` },
    ...(isAdmin ? [
      { name: 'Employee ', icon: Users, path: `${basePath}/employees` },
      { name: 'Units', icon: Building, path: `${basePath}/units` },
      { name: 'Departments', icon: Building2, path: `${basePath}/departments` },
      { name: 'Reports', icon: FileText, path: `${basePath}/reports` }
    ] : []),
    { name: 'Settings', icon: Settings, path: `${basePath}/profile` },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-gray-900/20 backdrop-blur-sm z-50 lg:hidden transition-all duration-300"
          onClick={onClose}
        ></div>
      )}

      {/* Sidebar / Right Drawer */}
      <aside className={`
        fixed inset-y-0 right-0 w-72 bg-white z-50 transform transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] border-l border-gray-100
        lg:static lg:translate-x-0 ${isOpen ? 'translate-x-0' : 'translate-x-full'}
      `}>
    

        <div className="p-6">
          <div className="flex items-center gap-4 mb-8 p-4 bg-gray-50 rounded-2xl">
             <div className="w-12 h-12 rounded-full border-2 border-white shadow-sm flex items-center justify-center bg-primary text-white font-black text-lg">
                {user?.name?.charAt(0) || 'U'}
             </div>
             <div className="flex-1 overflow-hidden">
                <p className="font-bold text-gray-900 truncate">{user?.name || 'User'}</p>
                <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest truncate">{user?.role || 'Member'}</p>
             </div>
          </div>

          <nav className="space-y-1.5">
            {menuItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={onClose}
                className={({ isActive }) => `
                  flex items-center gap-4 px-5 py-3.5 rounded-xl transition-all group
                  ${isActive 
                    ? 'bg-primary/10 text-primary shadow-sm' 
                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}
                `}
              >
                {({ isActive }) => (
                  <>
                    <item.icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110' : 'group-hover:scale-110'}`} />
                    <span className="font-bold tracking-tight text-sm">{item.name}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="absolute bottom-6 left-6 right-6">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-4 px-6 py-4 w-full text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-2xl transition-all group font-bold text-sm"
          >
            <LogOut className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Desktop Persistent Mini-Sidebar (Optional) - User asked for right drawer mobile, desktop collapsible sidebar */}
      {/* For now let's focus on the drawer logic as requested. */}
    </>
  );
};

export default DrawerMenu;
