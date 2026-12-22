const storageKey = "hrdb:sss-contribution-create-employer";
const subscribers = new Set<() => void>();
const activeEmployerIds = new Set<string>();

function notifySubscribers() {
  subscribers.forEach((subscriber) => subscriber());
}

export function subscribeToSssContributionCreateIntent(subscriber: () => void) {
  subscribers.add(subscriber);
  return () => subscribers.delete(subscriber);
}

export function startSssContributionCreateIntent(employerId: string) {
  window.sessionStorage.setItem(storageKey, employerId);
  activeEmployerIds.clear();
  notifySubscribers();
}

export function hasSssContributionCreateIntent(employerId: string) {
  if (typeof window === "undefined") return false;
  return activeEmployerIds.has(employerId) || window.sessionStorage.getItem(storageKey) === employerId;
}

export function activateSssContributionCreateIntent(employerId: string) {
  const pendingEmployerId = window.sessionStorage.getItem(storageKey);
  if (pendingEmployerId === employerId) activeEmployerIds.add(employerId);
  notifySubscribers();
}

export function clearSssContributionCreateIntent(employerId?: string) {
  if (employerId === undefined) {
    window.sessionStorage.removeItem(storageKey);
    activeEmployerIds.clear();
  } else {
    if (window.sessionStorage.getItem(storageKey) === employerId) window.sessionStorage.removeItem(storageKey);
    activeEmployerIds.delete(employerId);
  }
  notifySubscribers();
}
