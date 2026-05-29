import { useCallback } from 'react';
import { useAuth } from '../providers/AuthTokenProvider';

/**
 * Role hierarchy - defines which roles have access to which features
 * Higher roles automatically include permissions from lower roles
 */
const ROLE_HIERARCHY = {
  admin: ['admin', 'moderator', 'student'],
  moderator: ['moderator', 'student'],
  studen: ['student'],
  // Add other roles as needed
};

/**
 * Hook for role-based access control
 * @returns {Object} RBAC helper functions
 */
export function useRBAC() {
  const { userRole, hasRole } = useAuth();

  /**
   * Check if user has at least the specified minimum role level
   * @param {string} minRequiredRole - The minimum role required
   * @returns {boolean} Whether user has sufficient permissions
   */
  const hasMinimumRole = useCallback((minRequiredRole) => {
    if (!userRole || !minRequiredRole) return false;

    // Direct role check
    if (userRole === minRequiredRole) return true;

    // Check if user's role includes the required role in hierarchy
    return ROLE_HIERARCHY[userRole]?.includes(minRequiredRole) || false;
  }, [userRole]);

  /**
   * Check if user has permission to access a specific feature
   * @param {string} featureRole - The role required for this feature
   * @returns {boolean} Whether user has permission
   */
  const canAccess = useCallback((featureRole) => {
    // If no role required, everyone can access
    if (!featureRole) return true;

    // Multiple role check (any of these roles grants access)
    if (Array.isArray(featureRole)) {
      return featureRole.some(role => hasRole(role) || hasMinimumRole(role));
    }

    // Single role check
    return hasRole(featureRole) || hasMinimumRole(featureRole);
  }, [hasRole, hasMinimumRole]);

  return {
    userRole,
    hasRole,
    hasMinimumRole,
    canAccess,
    isAdmin: userRole === 'admin',
    isModerator: userRole === 'moderator' || userRole === 'admin',
    isUser: !!userRole // Any authenticated user has at least 'student' role
  };
}