// Retain hosted preview embedding and existing auth/cache behavior.
export function htmlHeaders(existing={}){return {'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin','Permissions-Policy':'camera=(), microphone=(), geolocation=()',...existing};}
