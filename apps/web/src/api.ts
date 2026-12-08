
/// <reference types="vite/client" />

const configuredOrigin = (
  import.meta.env.VITE_PUBLIC_API_ORIGIN ?? ''
).trim();

let originEnd = configuredOrigin.length;

while (
  originEnd > 0 &&
  configuredOrigin.charAt(originEnd - 1) === '/'
) {
  originEnd -= 1;
}

const apiOrigin = configuredOrigin.slice(0, originEnd);

export function apiUrl(path: `/api/${string}`): string {
  return `${apiOrigin}${path}`;
}
