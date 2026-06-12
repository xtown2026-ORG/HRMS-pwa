import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getStoredToken, getStoredUser } from '../utils/storage';

/**
 * Purely synchronous, declarative ProtectedRoute.
 * Fixed: No internal state or useEffect to prevent recursive re-renders.
 */
const ProtectedRoute = ({ children, allowedRoles = null }) => {
  const location = useLocation();
  
  // Requirement: Synchronous auth check in render
  const token = getStoredToken();
  const user = getStoredUser();

  // Synchronized logic: Must have both token and user to be "Authenticated"
  // Requirement: Return conditionally using <Navigate />
  if (!token || !user) {
    console.log('--- PROTECTED ROUTE: Auth incomplete, redirecting to login ---');
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    const userRole = String(user?.role || '').toUpperCase();
    const normalizedAllowedRoles = allowedRoles.map((role) => String(role || '').toUpperCase());

    if (!normalizedAllowedRoles.includes(userRole)) {
      const fallbackPath =
        userRole === 'SUPERADMIN'
          ? '/superadmin'
          : userRole === 'ADMIN'
            ? '/admin'
            : '/attendance';

      return <Navigate to={fallbackPath} replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
