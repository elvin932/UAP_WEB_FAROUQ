export const API_BASE_URL = (document.querySelector('meta[name="api-base"]')?.content || location.origin + '/api').replace(/\/+$/, '');
export const STORAGE_KEYS = { TOKEN: 'flipplay_jwt_token', USER: 'flipplay_user' };
