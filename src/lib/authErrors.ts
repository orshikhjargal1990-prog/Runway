import { isAuthRetryableFetchError } from '@supabase/supabase-js';

export const NETWORK_ERROR_MESSAGE = 'Сервертэй холбогдож чадсангүй. Интернэт холболтоо шалгаад дахин оролдоно уу.';

// True when the request never reached Supabase (no network, DNS failure, timeout, abort).
export function isNetworkError(error: unknown): boolean {
  if (!error) return false;
  if (isAuthRetryableFetchError(error)) return true;
  const name = (error as { name?: unknown }).name;
  const message = String((error as { message?: unknown }).message ?? '');
  return (
    name === 'AbortError' ||
    name === 'TypeError' ||
    /network request failed|failed to fetch|fetch failed|aborted|timeout/i.test(message)
  );
}
