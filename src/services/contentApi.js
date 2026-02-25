const ENV_API_BASE_URL = (import.meta.env.VITE_API_URL || '').trim();
const REQUEST_TIMEOUT_MS = 5000;
const OFFLINE_COOLDOWN_MS = 6000;

let preferredBaseUrl = null;
let offlineCooldownUntil = 0;

function buildBaseUrls() {
  const urls = [];

  // If an explicit API URL is configured, use only that
  if (ENV_API_BASE_URL) {
    urls.push(ENV_API_BASE_URL);
    return [...new Set(urls)];
  }

  if (typeof window !== 'undefined' && window.location?.hostname) {
    const hostname = window.location.hostname;
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';

    if (!isLocalhost) {
      // Production (Vercel, etc.): use same-origin relative paths
      urls.push('');
      return urls;
    }

    // Development: try common local ports
    urls.push(`${window.location.protocol}//${hostname}:5050`);
    urls.push(`${window.location.protocol}//127.0.0.1:5050`);
    urls.push(`${window.location.protocol}//${hostname}:3000`);
    urls.push(`${window.location.protocol}//127.0.0.1:3000`);
  }

  urls.push('http://localhost:5050');
  urls.push('http://127.0.0.1:5050');
  urls.push('http://localhost:3000');
  urls.push('http://127.0.0.1:3000');
  urls.push('');

  return [...new Set(urls)];
}

function isHtmlResponse(rawText) {
  return rawText.startsWith('<!DOCTYPE') || rawText.startsWith('<html');
}

async function parseJson(response) {
  const contentType = response.headers.get('content-type') || '';
  const rawText = await response.text();

  if (!contentType.includes('application/json')) {
    const error = new Error('Invalid API response format.');
    error.isHtml = isHtmlResponse(rawText);
    throw error;
  }

  const data = rawText ? JSON.parse(rawText) : {};
  if (!response.ok) {
    throw new Error(data.message || 'Request failed.');
  }
  return data;
}

function composeBaseUrls() {
  const baseUrls = buildBaseUrls();
  if (!preferredBaseUrl) return baseUrls;
  return [preferredBaseUrl, ...baseUrls.filter((item) => item !== preferredBaseUrl)];
}

function isLikelyNetworkError(error) {
  return error?.name === 'TypeError' || error?.name === 'AbortError';
}

async function fetchWithTimeout(url, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...(options || {}), signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function requestWithFallback(path, options) {
  const now = Date.now();
  if (now < offlineCooldownUntil) {
    throw new Error('Backend API is offline. Please run `npm run dev` from the project root.');
  }

  const baseUrls = composeBaseUrls();
  let lastError = null;
  let sawHtml = false;
  let sawNetworkFailure = false;

  for (const baseUrl of baseUrls) {
    const url = baseUrl ? `${baseUrl}${path}` : path;

    try {
      const response = await fetchWithTimeout(url, options);
      const parsed = await parseJson(response);
      preferredBaseUrl = baseUrl;
      return parsed;
    } catch (error) {
      lastError = error;
      if (error?.isHtml) {
        sawHtml = true;
      } else if (isLikelyNetworkError(error)) {
        sawNetworkFailure = true;
      } else {
        // API-level errors should surface immediately.
        throw error;
      }
      continue;
    }
  }

  if (sawNetworkFailure) {
    offlineCooldownUntil = Date.now() + OFFLINE_COOLDOWN_MS;
    throw new Error('Cannot connect to backend API. Start server_side with `npm run dev` from project root.');
  }

  if (sawHtml || lastError?.isHtml) {
    throw new Error('Backend API route is not reachable from current frontend origin. Run root `npm run dev` or set `VITE_API_URL` to your backend URL.');
  }

  throw new Error(lastError?.message || 'Cannot connect to backend API.');
}

export async function getSiteContent() {
  return requestWithFallback('/api/site-content');
}

export async function adminLogin(password) {
  return requestWithFallback('/api/admin/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
}

export async function adminLogout(token) {
  return requestWithFallback('/api/admin/auth/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function getRecoveryQuestion() {
  return requestWithFallback('/api/admin/auth/recovery-question');
}

export async function requestPasswordReset(recoveryAnswer) {
  return requestWithFallback('/api/admin/auth/request-reset', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recoveryAnswer }),
  });
}

export async function resetPassword(payload) {
  return requestWithFallback('/api/admin/auth/reset-password', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function updateSiteContent(content, token) {
  return requestWithFallback('/api/admin/site-content', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(content),
  });
}

export async function getSiteContentHistory(token) {
  return requestWithFallback('/api/admin/site-content/history', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function restoreSiteContentSnapshot(snapshot, token) {
  return requestWithFallback('/api/admin/site-content/restore', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ snapshot }),
  });
}

export async function submitContactSubmission(payload) {
  return requestWithFallback('/api/contact-submissions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function getContactSubmissions(token) {
  return requestWithFallback('/api/admin/contact-submissions', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function markContactSubmissionRead(id, token) {
  return requestWithFallback(`/api/admin/contact-submissions/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function deleteContactSubmission(id, token) {
  return requestWithFallback(`/api/admin/contact-submissions/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function submitPublicReview(payload) {
  return requestWithFallback('/api/reviews', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function getPublicReviews() {
  return requestWithFallback('/api/reviews');
}

export async function getAdminReviews(token) {
  return requestWithFallback('/api/admin/reviews', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function setAdminReviewVisibility(id, visible, token) {
  return requestWithFallback(`/api/admin/reviews/${encodeURIComponent(id)}/visibility`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ visible }),
  });
}

export async function deleteAdminReview(id, token) {
  return requestWithFallback(`/api/admin/reviews/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function submitReviewEditRequest(payload) {
  return requestWithFallback('/api/reviews/edit-request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
}

export async function getReviewEditRequests(token) {
  return requestWithFallback('/api/admin/review-edit-requests', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function markReviewEditRequestRead(id, token) {
  return requestWithFallback(`/api/admin/review-edit-requests/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function applyReviewEditRequest(id, token) {
  return requestWithFallback(`/api/admin/review-edit-requests/${encodeURIComponent(id)}/apply`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function deleteReviewEditRequest(id, token) {
  return requestWithFallback(`/api/admin/review-edit-requests/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}

export async function checkBackendHealth() {
  try {
    await requestWithFallback('/api/health');
    return { online: true, message: 'Backend connected.' };
  } catch {
    return {
      online: false,
      message: 'Backend API is offline. Run `npm run dev` from /Users/emonreja/Desktop/Tasnim/business',
    };
  }
}
