export function getTodayKey(): string {
  return new Date().toISOString().split('T')[0];
}

export function getDateKey(date: Date): string {
  return date.toISOString().split('T')[0];
}

export function getDateRangeStart(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
}

export function formatTime(): string {
  return new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}
