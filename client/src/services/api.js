const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

async function request(path, { method = 'GET', token, body } = {}) {
  const headers = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || 'સર્વર સાથે જોડાણમાં ભૂલ આવી.');
    error.status = response.status;
    error.fields = data.fields || null;
    throw error;
  }
  return data;
}

export const api = {
  getHealth: () => request('/api/health'),
  demoLogin: (email, password) =>
    request('/api/auth/demo-login', {
      method: 'POST',
      body: { email, password }
    }),
  getMe: (token) => request('/api/auth/me', { token }),
  listPublicHome: () => request('/api/members/public'),
  listMembers: (token) => request('/api/members', { token }),
  createMember: (token, member) =>
    request('/api/members', { method: 'POST', token, body: member }),
  updateMember: (token, id, member) =>
    request(`/api/members/${id}`, { method: 'PUT', token, body: member }),
  deleteMember: (token, id) =>
    request(`/api/members/${id}`, { method: 'DELETE', token }),
  listUsers: (token) => request('/api/users', { token }),
  createUser: (token, payload) =>
    request('/api/users', { method: 'POST', token, body: payload }),
  updateUserRole: (token, uid, role) =>
    request(`/api/users/${uid}`, { method: 'PATCH', token, body: { role } }),
  resetUserPassword: (token, uid, password) =>
    request(`/api/users/${uid}/password`, { method: 'PATCH', token, body: { password } }),
  listColumns: (token) => request('/api/columns', { token }),
  createColumn: (token, payload) =>
    request('/api/columns', { method: 'POST', token, body: payload }),
  updateColumn: (token, id, payload) =>
    request(`/api/columns/${id}`, { method: 'PUT', token, body: payload }),
  deleteColumn: (token, id) =>
    request(`/api/columns/${id}`, { method: 'DELETE', token }),
  restoreDefaultColumns: (token) =>
    request('/api/columns/restore-defaults', { method: 'POST', token })
};
