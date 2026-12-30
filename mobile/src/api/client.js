import Constants from 'expo-constants';

function normalizeBaseUrl(url) {
  return String(url).trim().replace(/\/+$/, '');
}

function deriveBaseUrl() {
  const fromEnvironment = process.env.EXPO_PUBLIC_API_URL;

  if (fromEnvironment) {
    return normalizeBaseUrl(fromEnvironment);
  }

  const hostUri =
    Constants.expoConfig?.hostUri ||
    Constants.expoGoConfig?.debuggerHost ||
    Constants.manifest2?.extra?.expoClient?.hostUri;

  const host = hostUri?.split(':')[0];

  if (host) {
    return `http://${host}:8080/api`;
  }

  return 'http://localhost:8080/api';
}

export const API_BASE_URL = deriveBaseUrl();

let authToken = null;
let unauthorizedHandler = null;

export function setAuthToken(token) {
  authToken = token;
}

export function getAuthToken() {
  return authToken;
}

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

export class ApiError extends Error {
  constructor(message, status = 0, errors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

function firstValidationMessage(errors) {
  if (!errors || typeof errors !== 'object') return null;

  for (const messages of Object.values(errors)) {
    if (Array.isArray(messages) && messages.length > 0) {
      return messages[0];
    }
  }

  return null;
}

async function parseResponse(response) {
  const text = await response.text();

  if (!text) return null;

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function apiRequest(path, options = {}) {
  const {
    method = 'GET',
    body,
    headers = {},
    auth = true,
    timeoutMs = 30000,
  } = options;

  const finalHeaders = {
    Accept: 'application/json',
    ...headers,
  };

  if (auth && authToken) {
    finalHeaders.Authorization = `Bearer ${authToken}`;
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  if (body && !isFormData) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timedOut = false;
  const timer = controller && timeoutMs > 0
    ? setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, timeoutMs)
    : null;

  let response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
      signal: controller ? controller.signal : undefined,
    });
  } catch {
    if (timedOut) {
      throw new ApiError(
        'Máy chủ UniShare phản hồi quá lâu. Kiểm tra Wi-Fi, địa chỉ API và việc server Java (Spring Boot) đang chạy.',
        0,
      );
    }

    throw new ApiError(
      'Không thể kết nối đến máy chủ UniShare. Kiểm tra Wi-Fi, địa chỉ API và việc server Java (Spring Boot) đang chạy.',
      0,
    );
  } finally {
    if (timer) clearTimeout(timer);
  }

  const payload = await parseResponse(response);

  if (!response.ok) {
    if (response.status === 401 && auth && unauthorizedHandler) {
      unauthorizedHandler();
    }

    let message = payload?.message;

    if (!message) {
      message = firstValidationMessage(payload?.errors);
    }

    if (!message) {
      message = `Yêu cầu thất bại (HTTP ${response.status}).`;
    }

    throw new ApiError(message, response.status, payload?.errors ?? null);
  }

  return payload;
}
