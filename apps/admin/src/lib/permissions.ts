import type { Role } from './types';

const ADMIN_ROLES: Role[] = ['SUPPORT', 'FINANCE', 'ADMIN', 'SUPER_ADMIN'];
const FINANCE_ROLES: Role[] = ['FINANCE', 'ADMIN', 'SUPER_ADMIN'];
const WRITE_ROLES: Role[] = ['ADMIN', 'SUPER_ADMIN'];
const SUPPORT_ROLES: Role[] = ['SUPPORT', 'ADMIN', 'SUPER_ADMIN'];

export const isAdminRole = (role: Role | undefined): boolean => !!role && ADMIN_ROLES.includes(role);

export const canWriteContent = (role: Role | undefined): boolean => !!role && WRITE_ROLES.includes(role);
export const canManageFinance = (role: Role | undefined): boolean => !!role && FINANCE_ROLES.includes(role);
export const canViewReports = (role: Role | undefined): boolean => !!role && FINANCE_ROLES.includes(role);
export const canViewAudit = (role: Role | undefined): boolean => role === 'ADMIN' || role === 'SUPER_ADMIN';
export const canViewSupport = (role: Role | undefined): boolean => !!role && SUPPORT_ROLES.includes(role);
export const canManageAdmins = (role: Role | undefined): boolean => role === 'SUPER_ADMIN';
export const canEditSettings = (role: Role | undefined): boolean => role === 'SUPER_ADMIN';
export const canViewSettings = (role: Role | undefined): boolean => role === 'ADMIN' || role === 'SUPER_ADMIN';
export const canManageDeliveries = (role: Role | undefined): boolean => !!role && WRITE_ROLES.includes(role);
export const canChangeRoles = (role: Role | undefined): boolean => role === 'SUPER_ADMIN';

export const ROLE_LABELS: Record<Role, string> = {
  USER: 'Customer',
  SUPPORT: 'Support',
  FINANCE: 'Finance',
  ADMIN: 'Admin',
  SUPER_ADMIN: 'Super admin',
};
