export interface OperationalErrorEntry {
  id: string;
  code: string;
  statusCode: number;
  message: string;
  path: string;
  method: string;
  timestamp: string;
}

const MAX_ERRORS = 25;
const recentErrors: OperationalErrorEntry[] = [];

export function recordOperationalError(entry: Omit<OperationalErrorEntry, 'id' | 'timestamp'>) {
  recentErrors.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...entry,
    timestamp: new Date().toISOString(),
  });
  if (recentErrors.length > MAX_ERRORS) {
    recentErrors.length = MAX_ERRORS;
  }
}

export function getRecentOperationalErrors(): OperationalErrorEntry[] {
  return [...recentErrors];
}
