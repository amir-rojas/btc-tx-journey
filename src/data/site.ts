/** The sections of the site, in reading order. The top menu and the phone tab bar both come from here. */
export const SECTIONS = [
	{ id: 'viaje', href: '/', label: 'El viaje', icon: 'M4 18 L10 12 L14 15 L20 6 M15 6 H20 V11' },
	{ id: 'fundamentos', href: '/fundamentos', label: 'Fundamentos', icon: 'M12 4 L20 8 L12 12 L4 8 Z M4 12 L12 16 L20 12 M4 16 L12 20 L20 16' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

/** Each network has its own pages, so the choice lives in the URL. */
export const NETWORKS = [
	{ id: 'btc', href: '/', label: 'Bitcoin' },
	{ id: 'eth', href: '/ethereum', label: 'Ethereum' },
] as const;

export type NetworkId = (typeof NETWORKS)[number]['id'];
