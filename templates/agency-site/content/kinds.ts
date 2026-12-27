/** The kinds of work, in the order of the filter. A project names one of them, and the build says where one doesn't. */
export const kinds = ["Homes", "Schools and libraries", "Towns and coasts"] as const;

export type Kind = (typeof kinds)[number];
