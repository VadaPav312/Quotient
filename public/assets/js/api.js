// Thin client for the server API. Throws Error(message) on failure.
export async function api(path, { method = 'POST', body, signal } = {}) {
  let res;
  try {
    res = await fetch(path, { method, signal, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw Object.assign(new Error('Could not reach the server. Check your connection.'), { status: 0 });
  }
  let data = null;
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok) throw Object.assign(new Error(data?.error || `Request failed (${res.status}).`), { status: res.status });
  return data;
}
export const ai = (task, payload, opts) => api('/api/ai', { body: { task, ...payload }, ...opts });
export const vision = (task, payload, opts) => api('/api/vision', { body: { task, ...payload }, ...opts });
