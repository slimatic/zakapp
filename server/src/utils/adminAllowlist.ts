/**
 * `ADMIN_EMAILS` is an allowlist of addresses, not of user rows: any account
 * whose email lands on it becomes admin. Signup and profile changes must not
 * hand that address to someone who does not own the mailbox, so both refuse it.
 * Unset or empty means nothing is reserved.
 */
export function isReservedAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const normalized = String(email).trim().toLowerCase();
  return (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)
    .includes(normalized);
}
