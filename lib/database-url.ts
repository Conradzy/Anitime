/** App queries use Supabase transaction pooling; migration config stays separate. */
export function runtimeDatabaseUrl(value: string): string {
  const url = new URL(value);
  if (url.hostname.endsWith('.pooler.supabase.com') && url.port === '5432') {
    url.port = '6543';
    return url.toString();
  }
  return value;
}
