/**
 * Three plain counts and nothing else: cards opened, cards shared, visits from shared links.
 * No identifiers, no cookies, no names, no cities. Set VITE_COUNT_URL at build time to an address of our own that adds one
 * for each word it is sent. While it is not set, nothing leaves the page.
 */
const URL_ = import.meta.env.VITE_COUNT_URL as string | undefined
export type Count = 'card-opened' | 'card-shared' | 'shared-visit'
export function count(what: Count) { if (!URL_) return; try { navigator.sendBeacon(URL_, what) } catch { /* never mind */ } }
