export const getRoleHomePath = (role) => {
  if (role === 'admin' || role === 'manager') return '/admin/dashboard';
  if (role === 'provider') return '/provider/dashboard';
  if (role === 'driver') return '/driver/dashboard';
  if (role === 'customer') return '/customer/dashboard';
  return '/';
};
