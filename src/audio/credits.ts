/** The recordings we may play, straight from data/music/credits.json (the build checks that file). No file yet means no recordings, not an error. */
export interface Credit { stop: string; file: string; title: string; performer: string; place: string; source: string; licence: string; licenceUrl: string; songRights: string; checked: string; changes?: string }
const found = import.meta.glob<Credit[]>('../../data/music/credits.json', { eager: true, import: 'default' })
/** Built with VITE_HOLD_MUSIC=1: no recordings, so no credits for them either. */
const held = !!import.meta.env.VITE_HOLD_MUSIC
export const CREDITS: Credit[] = held ? [] : Object.values(found)[0] ?? []
const amb = (c: Credit) => /(?:^|\/)amb-([a-z-]+)\.\w+$/.exec(c.file ?? '')?.[1]
/** The recorded one-off sounds: audio/hoho.m4a, and more takes of it as audio/hoho-2.m4a and so on. */
const take = (c: Credit) => /(?:^|\/)(hoho)(?:-\d+)?\.\w+$/.exec(c.file ?? '')?.[1]
/** The music for a stop. */
export const recordingFor = (id: string, list = CREDITS): Credit | undefined => list.find(c => c.stop === id && c.file && !amb(c) && !take(c))
/** A real recording of the sea, crickets and so on: audio/amb-sea.m4a, or audio/amb-sea-honolulu.m4a for one stop only. */
export const ambienceFor = (kind: string, id: string, list = CREDITS): Credit | undefined => list.find(c => amb(c) === `${kind}-${id}`) ?? list.find(c => amb(c) === kind)
export const isAmbience = (c: Credit) => !!amb(c)
/** Every take of a one-off sound. Empty means it is made by code (waves.ts). */
export const takesOf = (shot: string, list = CREDITS): Credit[] => list.filter(c => take(c) === shot)
export const isTake = (c: Credit) => !!take(c)
