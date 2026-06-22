export type SavedLoginAccount = {
  account: string;
  password: string;
  savedAt: number;
};

export const MAX_SAVED_LOGIN_ACCOUNTS = 10;
const STORAGE_KEY = "truck-charge-saved-logins";

function normalizeEntry(value: unknown): SavedLoginAccount | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const entry = value as Partial<SavedLoginAccount>;
  if (
    typeof entry.account !== "string" ||
    typeof entry.password !== "string" ||
    !entry.account.trim() ||
    !entry.password
  ) {
    return null;
  }

  return {
    account: entry.account.trim(),
    password: entry.password,
    savedAt:
      typeof entry.savedAt === "number" && Number.isFinite(entry.savedAt)
        ? entry.savedAt
        : Date.now(),
  };
}

export function loadSavedLoginAccounts(): SavedLoginAccount[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    const seen = new Set<string>();
    const entries: SavedLoginAccount[] = [];

    for (const item of parsed) {
      const entry = normalizeEntry(item);
      if (!entry || seen.has(entry.account)) {
        continue;
      }
      seen.add(entry.account);
      entries.push(entry);
    }

    return entries
      .sort((a, b) => b.savedAt - a.savedAt)
      .slice(0, MAX_SAVED_LOGIN_ACCOUNTS);
  } catch {
    return [];
  }
}

function persistSavedLoginAccounts(entries: SavedLoginAccount[]) {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(entries.slice(0, MAX_SAVED_LOGIN_ACCOUNTS)),
  );
}

export function saveLoginAccount(
  account: string,
  password: string,
): SavedLoginAccount[] {
  const trimmedAccount = account.trim();
  if (!trimmedAccount || !password) {
    return loadSavedLoginAccounts();
  }

  const now = Date.now();
  const nextEntry: SavedLoginAccount = {
    account: trimmedAccount,
    password,
    savedAt: now,
  };

  const next = [
    nextEntry,
    ...loadSavedLoginAccounts().filter((item) => item.account !== trimmedAccount),
  ].slice(0, MAX_SAVED_LOGIN_ACCOUNTS);

  persistSavedLoginAccounts(next);
  return next;
}

export function removeSavedLoginAccount(account: string): SavedLoginAccount[] {
  const trimmedAccount = account.trim();
  const next = loadSavedLoginAccounts().filter(
    (item) => item.account !== trimmedAccount,
  );
  persistSavedLoginAccounts(next);
  return next;
}
