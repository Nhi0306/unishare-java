import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

import { API_BASE_URL, apiRequest, getAuthToken } from './client';

function mimeTypeFor(fileType) {
  switch (String(fileType || '').toLowerCase()) {
    case 'pdf':
      return 'application/pdf';
    case 'doc':
      return 'application/msword';
    case 'docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case 'ppt':
      return 'application/vnd.ms-powerpoint';
    case 'pptx':
      return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    default:
      return 'application/octet-stream';
  }
}

function resolveDownloadUrl(path) {
  if (/^https?:\/\//i.test(path)) {
    return path;
  }

  const origin = API_BASE_URL.replace(/\/api\/?$/, '');

  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
}

function buildQuery(params) {
  const parts = [];

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
  });

  return parts.length ? `?${parts.join('&')}` : '';
}

export function login(email, password) {
  return apiRequest('/login', {
    method: 'POST',
    auth: false,
    body: { email, password },
  });
}

export function register(payload) {
  return apiRequest('/register', {
    method: 'POST',
    auth: false,
    body: payload,
  });
}

export function forgotPassword(email) {
  return apiRequest('/forgot-password', {
    method: 'POST',
    auth: false,
    body: { email },
  });
}

export function resetPassword({ email, code, password, passwordConfirmation }) {
  return apiRequest('/reset-password', {
    method: 'POST',
    auth: false,
    body: {
      email,
      code,
      password,
      password_confirmation: passwordConfirmation,
    },
  });
}

export function me(options = {}) {
  return apiRequest('/me', { timeoutMs: 6000, ...options });
}

export function logout() {
  return apiRequest('/logout', { method: 'POST' });
}

export function getDashboard() {
  return apiRequest('/dashboard');
}

export function getCategories() {
  return apiRequest('/categories');
}

export function getDocuments({ search = '', categoryId = null, page = 1 } = {}) {
  const query = buildQuery({
    search,
    category_id: categoryId,
    page,
  });

  return apiRequest(`/documents${query}`);
}

export function getDocument(id) {
  return apiRequest(`/documents/${id}`);
}

export function getMyDocuments(page = 1) {
  return apiRequest(`/my/documents${buildQuery({ page })}`);
}

export function getRequests(page = 1) {
  return apiRequest(`/requests${buildQuery({ page })}`);
}

export function getMyRequests(page = 1) {
  return apiRequest(`/my/requests${buildQuery({ page })}`);
}

export function createRequest({ title, description, categoryId }) {
  return apiRequest('/requests', {
    method: 'POST',
    body: {
      title,
      description,
      category_id: categoryId,
    },
  });
}

export function uploadDocument({ title, description, categoryId, file }) {
  const form = new FormData();

  form.append('title', title);

  if (description) {
    form.append('description', description);
  }

  if (categoryId) {
    form.append('category_id', String(categoryId));
  }

  form.append('document', {
    uri: file.uri,
    name: file.name || 'unishare-document.pdf',
    type: file.mimeType || 'application/octet-stream',
  });

  return apiRequest('/documents', {
    method: 'POST',
    body: form,
  });
}

// ===== API quan tri (admin) =====

export function getAdminDashboard() {
  return apiRequest('/admin/dashboard');
}

export function getAdminDocuments({ status = '', page = 1 } = {}) {
  return apiRequest(`/admin/documents${buildQuery({ status, page })}`);
}

export function getAdminRequests({ status = '', page = 1 } = {}) {
  return apiRequest(`/admin/requests${buildQuery({ status, page })}`);
}

export function approveAdminDocument(id) {
  return apiRequest(`/admin/documents/${id}/approve`, { method: 'POST' });
}

export function rejectAdminDocument(id) {
  return apiRequest(`/admin/documents/${id}/reject`, { method: 'POST' });
}

export function regenerateAdminDocumentSummary(id) {
  return apiRequest(`/admin/documents/${id}/summarize`, { method: 'POST' });
}

export function summarizeMissingAdminDocuments() {
  return apiRequest('/admin/documents/summarize-missing', { method: 'POST' });
}

export function approveAdminRequest(id) {
  return apiRequest(`/admin/requests/${id}/approve`, { method: 'POST' });
}

export function rejectAdminRequest(id, adminNote) {
  return apiRequest(`/admin/requests/${id}/reject`, {
    method: 'POST',
    body: { admin_note: adminNote },
  });
}

// ===== Chat ho tro sinh vien <-> admin =====

export function getConversations() {
  return apiRequest('/conversations');
}

export function openConversation({ requestId = null, subject = null } = {}) {
  return apiRequest('/conversations', {
    method: 'POST',
    body: {
      request_id: requestId,
      subject,
    },
  });
}

export function getConversationMessages(conversationId, afterId = null) {
  const query = afterId ? `?after_id=${encodeURIComponent(afterId)}` : '';

  return apiRequest(`/conversations/${conversationId}/messages${query}`);
}

export function sendConversationMessage(conversationId, body) {
  return apiRequest(`/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: { body },
  });
}

export function markConversationRead(conversationId) {
  return apiRequest(`/conversations/${conversationId}/read`, {
    method: 'POST',
  });
}

export function getChatUnreadCount() {
  return apiRequest('/conversations/unread-count');
}

export async function downloadDocument(document) {
  const url = document?.download_url || document?.admin_download_url;

  if (!url) {
    throw new Error('Tài liệu này chưa sẵn sàng để tải.');
  }

  const token = getAuthToken();
  const safeName = String(document.file_name || `unishare-${document.id}.pdf`)
    .replace(/[^\w.\- ]/g, '_');
  const target = `${FileSystem.cacheDirectory}${Date.now()}-${safeName}`;

  const result = await FileSystem.downloadAsync(
    resolveDownloadUrl(url),
    target,
    {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
  );

  if (result.status !== 200) {
    await FileSystem.deleteAsync(target, { idempotent: true });
    throw new Error(`Không thể tải tài liệu (HTTP ${result.status}).`);
  }

  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(result.uri, {
      dialogTitle: 'Mở tài liệu UniShare',
      mimeType: mimeTypeFor(document.file_type),
    });
  }

  return result.uri;
}
