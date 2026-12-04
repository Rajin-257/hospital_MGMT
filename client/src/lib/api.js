let csrfToken = null;
let csrfPromise = null;

async function ensureCsrf() {
  if (csrfToken) return csrfToken;
  if (!csrfPromise) {
    csrfPromise = fetch('/api/v1/auth/csrf', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        csrfToken = data?.data?.csrfToken || null;
        return csrfToken;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
}

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...(options.headers || {}) };
  const isForm = options.body instanceof FormData;

  if (!isForm && options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const token = await ensureCsrf();
    if (token) headers['X-CSRF-Token'] = token;
  }

  const res = await fetch(`/api/v1${path}`, {
    credentials: 'include',
    ...options,
    headers,
    body:
      options.body && !isForm && typeof options.body !== 'string'
        ? JSON.stringify(options.body)
        : options.body,
  });

  if (res.status === 403) {
    const peek = await res.clone().json().catch(() => ({}));
    if (peek.code === 'CSRF_INVALID') {
      csrfToken = null;
      const token = await ensureCsrf();
      if (token) headers['X-CSRF-Token'] = token;
      const retry = await fetch(`/api/v1${path}`, {
        credentials: 'include',
        ...options,
        headers,
        body:
          options.body && !isForm && typeof options.body !== 'string'
            ? JSON.stringify(options.body)
            : options.body,
      });
      const retryData = await retry.json().catch(() => ({}));
      if (!retry.ok || retryData.success === false) {
        const err = new Error(retryData.message || 'Request failed');
        err.code = retryData.code;
        err.details = retryData.details;
        err.status = retry.status;
        throw err;
      }
      return retryData;
    }
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.success === false) {
    const err = new Error(data.message || 'Request failed');
    err.code = data.code;
    err.details = data.details;
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => request(path),
  post: (path, body) => request(path, { method: 'POST', body }),
  patch: (path, body) => request(path, { method: 'PATCH', body }),
  upload: (path, formData) => request(path, { method: 'POST', body: formData }),
};
