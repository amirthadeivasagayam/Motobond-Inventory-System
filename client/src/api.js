const BASE_URL = import.meta.env.VITE_API_URL || '';

export async function apiFetch(path, options = {}) {
  const { body, headers, ...rest } = options;
  const serializedBody =
    body !== undefined && typeof body !== 'string' && !(body instanceof FormData)
      ? JSON.stringify(body)
      : body;

  const res = await fetch(`${BASE_URL}${path}`, {
    ...rest,
    headers: {
      ...(serializedBody instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: serializedBody,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const message =
      (data && typeof data === 'object' && (data.error || data.message)) ||
      (typeof data === 'string' && data) ||
      `Request failed with status ${res.status}`;
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    error.errors = (data && typeof data === 'object' && data.errors) || {};
    throw error;
  }

  return data;
}

export const api = {
  get: (path) => apiFetch(path, { method: 'GET' }),
  post: (path, body) => apiFetch(path, { method: 'POST', body }),
  put: (path, body) => apiFetch(path, { method: 'PUT', body }),
};

export default apiFetch;
