// Thin fetch wrapper for the versioned REST API (/api/v1).
// Success shape: { success: true, message, data, meta? }  Error shape: { success: false, message, errors }
const BASE_URL = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, errors = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

export async function apiGet(path, { params, signal, token } = {}) {
  const query = params
    ? '?' + new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')).toString()
    : '';
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}${query}`, {
      headers: {
        Accept: 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }
  let body = null;
  try {
    body = await response.json();
  } catch {
    /* non-JSON error pages are handled below */
  }
  if (!response.ok || !body?.success) {
    throw new ApiError(body?.message || 'Something went wrong on our side. Please try again.', {
      status: response.status,
      errors: body?.errors,
    });
  }
  return body;
}

export async function apiRequest(path, { method = 'GET', body, token, signal } = {}) {
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok || !payload?.success) {
      throw new ApiError(payload?.message || 'Something went wrong on our side. Please try again.', {
        status: response.status,
        errors: payload?.errors,
      });
    }
    return payload;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.name === 'AbortError') throw error;
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }
}

export async function apiDownload(path, { params, token, filename = 'download.csv' } = {}) {
  const query = params
    ? '?' + new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== '')).toString()
    : '';
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}${query}`, {
      headers: {
        Accept: 'text/csv, application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.');
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(body?.message || 'The report could not be downloaded.', {
      status: response.status,
      errors: body?.errors,
    });
  }

  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}
