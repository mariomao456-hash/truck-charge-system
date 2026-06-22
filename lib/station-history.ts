const MAX_STATION_HISTORY = 10;
const STORAGE_PREFIX = "charge-station-history:";

function getStorageKey(userKey: string) {
  return `${STORAGE_PREFIX}${userKey}`;
}

export function loadStationHistory(userKey: string): string[] {
  if (typeof window === "undefined" || !userKey) {
    return [];
  }

  try {
    const raw = localStorage.getItem(getStorageKey(userKey));
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .filter((item): item is string => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

export function saveStationHistory(userKey: string, stationName: string): string[] {
  if (typeof window === "undefined" || !userKey) {
    return [];
  }

  const trimmed = stationName.trim();
  if (!trimmed) {
    return loadStationHistory(userKey);
  }

  const next = [
    trimmed,
    ...loadStationHistory(userKey).filter((item) => item !== trimmed),
  ].slice(0, MAX_STATION_HISTORY);

  localStorage.setItem(getStorageKey(userKey), JSON.stringify(next));
  return next;
}

export function mergeStationHistory(...lists: string[][]): string[] {
  const seen = new Set<string>();
  const merged: string[] = [];

  for (const list of lists) {
    for (const item of list) {
      const trimmed = item.trim();
      if (!trimmed || seen.has(trimmed)) {
        continue;
      }
      seen.add(trimmed);
      merged.push(trimmed);
    }
  }

  return merged.slice(0, MAX_STATION_HISTORY);
}

export function filterStationHistory(history: string[], keyword: string) {
  const query = keyword.trim().toLowerCase();
  if (!query) {
    return history;
  }

  return history.filter((item) => item.toLowerCase().includes(query));
}
