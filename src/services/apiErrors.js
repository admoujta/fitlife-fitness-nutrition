import { isAxiosError, isCancel } from 'axios';

export class ApiError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {number | null} [status]
   * @param {unknown} [data]
   */
  constructor(code, message, status = null, data = null) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.data = data;
  }
}

/** @param {unknown} error */
export function normalizeApiError(error) {
  if (error instanceof ApiError) return error;
  if (isCancel(error)) {
    return new ApiError('cancelled', 'The request was cancelled.');
  }
  if (!isAxiosError(error)) {
    return new ApiError('unexpected_error', 'The request could not be completed.');
  }
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return new ApiError('timeout', 'The FitLife API took too long to respond.');
  }
  if (!error.response) {
    return new ApiError('network_error', 'The FitLife API could not be reached.');
  }

  const { status, data } = error.response;
  if (status >= 500) {
    return new ApiError('server_error', 'The FitLife API is temporarily unavailable.', status);
  }
  const details = data && typeof data === 'object' ? data : null;
  const message = typeof details?.detail === 'string' ? details.detail : 'The API rejected the request.';
  return new ApiError('http_error', message, status, details);
}
