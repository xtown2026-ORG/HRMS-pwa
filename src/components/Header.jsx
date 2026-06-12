import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import api from '../services/api';
import { Bell, Menu, User, LogOut, ChevronDown } from 'lucide-react';
import { clearStoredAuth, getStoredToken, getStoredUser } from '../utils/storage';

const Header = ({ onMenuClick }) => {
  const navigate = useNavigate();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  
  const user = getStoredUser();
  const role = (user?.role || '').toLowerCase();
  const isAdmin = role === 'admin';
  const basePath = isAdmin ? '/admin' : '/attendance';

  const [notifications, setNotifications] = useState([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationRef = useRef(null);

  const fetchNotifications = async () => {
    try {
      if (!isAdmin) return;
      const res = await api.get('/notifications');
      if (res?.data?.success) {
        setNotifications(Array.isArray(res?.data?.data) ? res.data.data : []);
      }
    } catch (err) {
      console.error("Failed to fetch notifications", err);
      setNotifications([]);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000); // 1 min poll
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsDropdownOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    clearStoredAuth();
    sessionStorage.clear();
    navigate('/login');
    setIsDropdownOpen(false);
  };

  const markRead = async () => {
    if (notifications.every(n => n.is_read)) return;
    try {
      await api.put('/notifications/read', {});
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const toggleNotifications = () => {
    const nextState = !isNotificationsOpen;
    setIsNotificationsOpen(nextState);
    if (nextState) {
      markRead();
    }
  };

  const goToProfile = () => {
    navigate(`${basePath}/profile`);
    setIsDropdownOpen(false);
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <header className="h-14 bg-white border-b border-gray-100 flex items-center justify-between px-6 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
          <span className="text-white font-black text-lg">A</span>
        </div>
        <h1 className="text-lg font-black text-gray-900 tracking-tight">Attendance</h1>
      </div>
      
      <div className="flex-1"></div>
      
      <div className="flex items-center gap-4">
        {isAdmin && (
          <div className="relative" ref={notificationRef}>
            <button 
              onClick={toggleNotifications}
              className={`relative p-2 text-gray-500 hover:text-primary transition-all rounded-xl ${isNotificationsOpen ? 'bg-primary/5 text-primary' : 'hover:bg-gray-50'}`}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-red-600 text-[10px] text-white flex items-center justify-center rounded-full font-black animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {isNotificationsOpen && (
              <div className="absolute right-0 mt-3 w-80 bg-white rounded-[24px] shadow-[0_20px_50px_-15px_rgba(0,0,0,0.15)] border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200 origin-top-right z-50">
                 <div className="px-6 py-4 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
                    <h3 className="text-sm font-black text-gray-900 tracking-tight">Administrative Logs</h3>
                    <span className="text-[10px] font-black uppercase text-blue-600 tracking-widest bg-blue-50 px-2 py-0.5 rounded-md">Live</span>
                 </div>
                 
                 <div className="max-h-[360px] overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="py-12 flex flex-col items-center justify-center text-center px-6">
                         <div className="w-12 h-12 bg-gray-50 rounded-2xl flex items-center justify-center mb-3">
                           <Bell className="text-gray-200" size={24} />
                         </div>
                         <p className="text-xs font-bold text-gray-400">No activity detected yet.</p>
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-50">
                        {notifications.map(n => (
                          <div key={n.id} className={`p-4 hover:bg-gray-50 transition-colors flex gap-3 ${!n.is_read ? 'bg-blue-50/30' : ''}`}>
                             <div className="w-8 h-8 rounded-xl bg-white border border-gray-100 flex items-center justify-center shrink-0 shadow-sm font-black text-[10px] text-blue-600">
                                {n.type?.charAt(0)}
                             </div>
                             <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-bold text-gray-800 leading-normal">{n.message}</p>
                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-1">
                                   {new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                             </div>
                             {!n.is_read && <div className="w-1.5 h-1.5 bg-blue-500 rounded-full mt-1 shrink-0"></div>}
                          </div>
                        ))}
                      </div>
                    )}
                 </div>
              </div>
            )}
          </div>
        )}
 
        <button 
          onClick={onMenuClick}
          className="p-2 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-xl transition-all lg:hidden"
        >
          <Menu className="w-6 h-6" />
        </button>

        {/* Profile Dropdown Container */}
        <div className="relative" ref={dropdownRef}>
          <button 
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className={`flex items-center gap-2 p-1 pr-2 rounded-full transition-all border ${isDropdownOpen ? 'bg-primary/5 border-primary/20 shadow-sm' : 'border-transparent hover:bg-gray-50'}`}
          >
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white text-xs font-black shadow-sm uppercase">
               {user?.name?.charAt(0) || 'U'}
            </div>
            <ChevronDown size={14} className={`text-gray-400 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180 text-primary' : ''}`} />
          </button>

          {/* Dropdown Menu */}
          {isDropdownOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] border border-gray-100 py-2.5 overflow-hidden animate-in fade-in zoom-in-95 duration-200 origin-top-right z-50">
              <div className="px-4 py-3 border-b border-gray-50 mb-1.5">
                 <p className="text-sm font-black text-gray-900 truncate">{user?.name || 'User'}</p>
                 <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-0.5">{user?.role || 'Member'}</p>
              </div>
              
              <button 
                onClick={goToProfile}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-gray-600 hover:text-primary hover:bg-primary/5 transition-colors group"
              >
                <div className="p-1.5 rounded-lg bg-gray-50 group-hover:bg-primary/10 text-gray-400 group-hover:text-primary transition-colors">
                  <User size={16} />
                </div>
                Edit Profile
              </button>

              <div className="px-2 my-1.5">
                <div className="h-px bg-gray-50"></div>
              </div>

              <button 
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-bold text-red-500 hover:bg-red-50 transition-colors group"
              >
                <div className="p-1.5 rounded-lg bg-red-50 text-red-400 group-hover:text-red-500 transition-colors">
                  <LogOut size={16} />
                </div>
                Logout
              </button>
            </div>
          )}
        </div>
        
      </div>
    </header>
  );
};

export default Header;
