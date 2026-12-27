import { isAddress, type Address } from 'viem';

const KEY = 'referrer';

/** Remembers who sent a visitor here, from ?ref= in the link, until they join. */
export function rememberInvite() {
  const ref = new URLSearchParams(window.location.search).get('ref');
  if (ref && isAddress(ref)) localStorage.setItem(KEY, ref);
}

export function invitedBy(): Address | null {
  const ref = localStorage.getItem(KEY);
  return ref && isAddress(ref) ? ref : null;
}

export const forgetInvite = () => localStorage.removeItem(KEY);

export function inviteLink(address: Address) {
  const url = new URL(import.meta.env.BASE_URL, window.location.origin);
  url.searchParams.set('ref', address);
  return url.href;
}
