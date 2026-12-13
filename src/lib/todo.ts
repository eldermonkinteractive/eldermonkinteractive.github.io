/** True when a value is still a placeholder (see CLAUDE.md, TODO rule). */
export const isTodo = (v: unknown): boolean => typeof v === 'string' && v.includes('TODO');

/** The value, or undefined when it is still a placeholder. */
export const known = <T>(v: T): T | undefined => (isTodo(v) ? undefined : v);

/** Drop placeholder entries from a list. */
export const knownList = <T>(list: T[]): T[] => list.filter((v) => !isTodo(v));
