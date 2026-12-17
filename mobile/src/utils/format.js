import { colors } from '../theme';

export function formatDate(value) {
  if (!value) return '—';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function formatDateTime(value) {
  if (!value) return '—';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatChatTime(value) {
  if (!value) return '';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  return date.toLocaleTimeString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatFileSize(bytes) {
  const size = Number(bytes) || 0;

  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function getInitials(name = '') {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'U';
  if (words.length === 1) return words[0].charAt(0).toUpperCase();

  return (words[0].charAt(0) + words[words.length - 1].charAt(0)).toUpperCase();
}

export function getFirstName(name = '') {
  const words = String(name).trim().split(/\s+/).filter(Boolean);
  return words.length ? words[words.length - 1] : 'bạn';
}

export function statusMeta(status) {
  switch (status) {
    case 'approved':
      return {
        label: 'Đã duyệt',
        color: colors.success,
        background: colors.successLight,
      };
    case 'rejected':
      return {
        label: 'Từ chối',
        color: colors.danger,
        background: colors.dangerLight,
      };
    case 'pending':
    default:
      return {
        label: 'Chờ duyệt',
        color: colors.warning,
        background: colors.warningLight,
      };
  }
}

export function roleLabel(role) {
  return role === 'admin' ? 'Quản trị viên' : 'Sinh viên';
}
