export const ROLE_GROUPS = {
    admin: ['admin', 'super-admin', 'owner', 'manager'],
    provider: ['provider', 'providers', 'cleaner', 'contractor', 'staff'],
    customer: ['customer', 'customers', 'client', 'clients'],
};

const normalize = (value) => String(value || '').trim().toLowerCase();

export const getUserRoles = (user) => {
    if (!user) return [];

    const possibleRoles = [
        user.role,
        user.role_name,
        user.type,
        ...(Array.isArray(user.roles) ? user.roles : []),
    ];

    return possibleRoles
        .map((role) => {
            if (typeof role === 'string') return normalize(role);
            return normalize(role?.name || role?.title || role?.slug);
        })
        .filter(Boolean);
};

export const hasAnyRole = (user, allowedRoles) => {
    const roles = getUserRoles(user);
    const allowed = allowedRoles.map(normalize);
    return roles.some((role) => allowed.includes(role));
};

export const getRoleHomeRoute = (user) => {
    if (hasAnyRole(user, ROLE_GROUPS.admin)) return 'AdminHome';
    if (hasAnyRole(user, ROLE_GROUPS.provider)) return 'ProviderHome';
    if (hasAnyRole(user, ROLE_GROUPS.customer)) return 'CustomerHome';

    return 'Unauthorized';
};
