export const jwtConfig = {
  secret: process.env.JWT_SECRET || 'autoflow_fallback_secret_change_in_production',
  expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '30d',
};
