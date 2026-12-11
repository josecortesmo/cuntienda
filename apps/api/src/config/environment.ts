export interface Environment {
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigins: string[];
}

const MIN_SECRET_LENGTH = 32;

const required = (key: string): string => {
  const value = process.env[key]?.trim();
  if (!value) throw new Error(`Variable de entorno requerida: ${key}`);
  return value;
};

export const loadEnvironment = (): Environment => {
  const databaseUrl = required('DATABASE_URL');
  if (!databaseUrl.startsWith('postgresql://') && !databaseUrl.startsWith('postgres://')) {
    throw new Error('DATABASE_URL debe ser una cadena de conexion PostgreSQL');
  }

  const jwtSecret = required('JWT_SECRET');
  if (jwtSecret.length < MIN_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET debe tener al menos ${MIN_SECRET_LENGTH} caracteres`);
  }

  const port = Number(process.env.PORT ?? 3000);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error('PORT debe ser un puerto valido');
  }

  return {
    port,
    databaseUrl,
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN?.trim() || '1d',
    corsOrigins: (process.env.CORS_ORIGIN ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0),
  };
};
