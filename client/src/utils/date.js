/**
 * Date utility helpers for WeShare
 */

/**
 * Returns current year-month key, e.g. "2026-10"
 */
export const getCurrentMonthKey = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

/**
 * Extracts year-month key from any ISO or date string, e.g. "2026-10"
 */
export const getMonthKey = (dateString) => {
  if (!dateString) return 'unknown';
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return 'unknown';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
};

/**
 * Converts a "YYYY-MM" key into a human-readable string, e.g. "October 2026"
 */
export const formatMonthLabel = (monthKey) => {
  if (!monthKey || monthKey === 'unknown') return 'Unknown Date';
  const parts = monthKey.split('-').map(Number);
  if (parts.length < 2 || isNaN(parts[0]) || isNaN(parts[1])) return 'Unknown Date';
  const [year, month] = parts;
  const d = new Date(year, month - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};

/**
 * Formats a date string to short format, e.g. "Oct 6, 2026"
 */
export const formatShortDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

/**
 * Formats a date string to full descriptive format, e.g. "Tuesday, October 6, 2026"
 */
export const formatFullDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

/**
 * Returns today's date formatted as "YYYY-MM-DD" for HTML date input values
 */
export const getTodayDateString = () => {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Converts any Date/ISO/date string to local "YYYY-MM-DD" for date pickers
 */
export const toDateInputString = (dateValue) => {
  if (!dateValue) return getTodayDateString();
  if (typeof dateValue === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
    return dateValue;
  }
  const d = new Date(dateValue);
  if (isNaN(d.getTime())) return getTodayDateString();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

/**
 * Formats a timestamp to readable date + time, e.g. "Dec 19, 2026, 2:15 AM"
 */
export const formatDateTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

/**
 * Formats a date into a human relative time string (e.g. "Just now", "5m ago", "2h ago", "Yesterday", "3d ago")
 */
export const formatRelativeTime = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return '';

  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 45) return 'Just now';
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays === 1) return 'Yesterday';
  if (diffInDays < 7) return `${diffInDays}d ago`;
  return formatShortDate(dateString);
};

/**
 * Checks if a given date string is within the last N days (default 7 days)
 */
export const isWithinLastDays = (dateString, days = 7) => {
  if (!dateString) return false;
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return false;
  const now = Date.now();
  const pastLimit = now - days * 24 * 60 * 60 * 1000;
  const futureLimit = now + 24 * 60 * 60 * 1000; // timezone buffer
  const t = date.getTime();
  return t >= pastLimit && t <= futureLimit;
};
