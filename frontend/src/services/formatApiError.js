const SERVICE_UNAVAILABLE =
  'ProQuest’s server is temporarily unavailable. Please try again in a moment.';

export function formatApiError(error) {
  const { status, data } = error?.response || {};

  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return 'The request took too long. Please try again in a moment.';
  }

  if (
    (error?.request && !error.response) ||
    [502, 503, 504].includes(status) ||
    (typeof data === 'string' && /^Proxy error:/i.test(data.trim()))
  ) {
    return SERVICE_UNAVAILABLE;
  }

  if (typeof data?.detail === 'string') {
    return data.detail;
  }

  if (status >= 500) {
    return 'ProQuest could not complete your request. Please try again in a moment.';
  }

  if (typeof data === 'string' && data.trim() && !data.trim().startsWith('<')) {
    return data;
  }

  return error?.message || 'Unexpected error';
}
