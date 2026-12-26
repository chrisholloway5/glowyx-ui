/**
 * How many pieces have come out since then. A sample that finds none: ask your own server, such as
 * `fetch("/api/pieces/count?since=" + since)`.
 */
export const countSince: (since: string) => Promise<number> = async () => 0;
