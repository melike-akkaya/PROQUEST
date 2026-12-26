const SERVICE_UNAVAILABLE =
  'ProQuest’s server is temporarily unavailable. Please try again in a moment.';

export function formatApiError(error) {
  const { status, data } = error?.response || {};

  if (status === 429) {
    const limit = typeof data?.detail === 'string' &&
      data.detail.match(/^Rate limit reached \(max (\d+) request\(s\) per (\d+)s\)/);
    if (limit) {
      const [, count, seconds] = limit;
      const period = { 60: 'minute', 3600: 'hour', 86400: 'day' }[seconds] || seconds + ' seconds';
      return `Shared OpenAI key limit reached (${count} requests per ${period}). Wait and try again or use your own API key.`;
    }
    if (data?.detail === 'Provider rate limit or quota reached. Try later or use another key.') {
      return 'The model provider’s rate limit or quota has been reached. Try again later or choose another model.';
    }
    return 'Too many requests. Please wait and try again.';
  }

  if (status === 403 && data?.detail === 'The provider rejected the API key or model access.') {
    return data.detail;
  }

  // Older deployments wrap provider errors in a generic gateway response.
  if (typeof data?.detail === 'string' &&
      /model_not_found|model_decommissioned|model.{0,120}(deprecated|retired|does not exist)/i.test(data.detail)) {
    return 'This model is no longer available or your key cannot access it. Refresh the page and choose another model.';
  }

  if (error?.code === 'ECONNABORTED' || error?.code === 'ETIMEDOUT') {
    return 'The request took too long. Please try again in a moment.';
  }

  if (
    (error?.request && !error.response) ||
    [502, 503, 504].includes(status) ||
    (typeof data === 'string' && /^Proxy error:|ECONNREFUSED/i.test(data.trim()))
  ) {
    return SERVICE_UNAVAILABLE;
  }

  if (typeof data?.detail === 'string') {
    if (/rate limit|quota|api key|api_key|authentication|unauthorized|overloaded|unavailable|timeout/i.test(data.detail)) {
      return 'The external language-model service could not complete the request. Check your API key, try again later, or choose another model.';
    }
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
