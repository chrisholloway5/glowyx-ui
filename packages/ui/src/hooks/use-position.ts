"use client";

import { useEffect, useRef, useState } from "react";
import { useStableCallback } from "./use-stable-callback.js";

/**
 * `"idle"` before the first question, and after `stop` when no place is known, `"asking"` while the browser is asked,
 * `"known"` with a position, and the three ways an answer can go wrong: `"refused"` (the person said
 * no), `"unavailable"` (no browser, no https, or the device has no place to give) and `"timeout"`.
 */
export type PositionStatus = "idle" | "asking" | "known" | "refused" | "unavailable" | "timeout";

export interface Position {
  latitude: number;
  longitude: number;
  /** How far the answer may be off, in metres. */
  accuracy: number;
  altitude: number | null;
  /** The way somebody moves, in degrees from north and clockwise. `null` while they stand still. */
  heading: number | null;
  /** In metres per second. */
  speed: number | null;
  /** When the answer was taken, as `Date.now()` gives it. */
  at: number;
}

export interface UsePositionOptions {
  /** Goes on telling the browser until `stop` or unmounting. Read at each `ask`. Default `false`. */
  watch?: boolean | undefined;
  /** The browser's `enableHighAccuracy`: slower, and nearer the truth. Default `false`. */
  precise?: boolean | undefined;
  /** How old an answer the browser may take from memory, in milliseconds. Default `0`. */
  maximumAge?: number | undefined;
  /** How long to wait for an answer, in milliseconds. Default `10000`. */
  timeout?: number | undefined;
  /** Called with every position the browser gives, the first included. */
  onPosition?: ((position: Position) => void) | undefined;
}

export interface UsePositionReturn {
  status: PositionStatus;
  /** The last position the browser gave. A fault keeps it. */
  position: Position | null;
  /** Asks the browser now, and gives the first answer: `null` when the place isn't known. */
  ask: () => Promise<Position | null>;
  /** Ends a watch or drops the answer still to come. The status becomes `"known"` or `"idle"`. */
  stop: () => void;
}

/** One question to the browser, and the watch it may have started. */
interface Request {
  watch: number | null;
  resolve: (position: Position | null) => void;
}

/** The browser's own API, which a server has none of. */
const browser = () => (typeof navigator === "undefined" ? undefined : navigator.geolocation);

/**
 * Says where the reader is on earth, how sure that is, and why it isn't known. It never asks by
 * itself: nothing goes to the browser until `ask` is called from a press, and a question that comes
 * before the component is on the page gets a no.
 */
export function usePosition({
  watch = false,
  precise = false,
  maximumAge = 0,
  timeout = 10_000,
  onPosition,
}: UsePositionOptions = {}): UsePositionReturn {
  const [state, setState] = useState<{ status: PositionStatus; position: Position | null }>({
    status: "idle",
    position: null,
  });

  /** The question now open. Only answers that come while it is here count. */
  const open = useRef<Request | null>(null);
  /** True until the component is on the page, and again once it is gone. */
  const gone = useRef(true);

  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
      const request = open.current;
      open.current = null;
      if (!request) return;
      const geo = browser();
      if (request.watch !== null && geo) geo.clearWatch(request.watch);
      request.resolve(null);
    };
  }, []);

  // The handler of the newest render: a watch goes on for hours.
  const tell = useStableCallback(onPosition);

  const ask = useStableCallback((): Promise<Position | null> => {
    const geo = browser();
    // The browser tells a place only to a page with https.
    if (gone.current || !geo || window.isSecureContext === false) {
      if (!gone.current) setState((now) => ({ status: "unavailable", position: now.position }));
      return Promise.resolve(null);
    }

    // A second question drops the first: its promise gives null, and its watch is cleared.
    const before = open.current;
    if (before) {
      if (before.watch !== null) geo.clearWatch(before.watch);
      before.resolve(null);
    }
    const request: Request = { watch: null, resolve: () => {} };
    open.current = request;
    setState((now) => ({ status: "asking", position: now.position }));

    const promise = new Promise<Position | null>((resolve) => {
      request.resolve = resolve;
    });
    const settings = { enableHighAccuracy: precise, maximumAge, timeout };
    /** The promise of a question is answered once, with the first position or the first fault. */
    let answered = false;

    const good = (answer: GeolocationPosition) => {
      if (open.current !== request || gone.current) return;
      const coords = answer.coords;
      const position: Position = {
        latitude: coords.latitude,
        longitude: coords.longitude,
        accuracy: coords.accuracy,
        altitude: coords.altitude,
        // Not a number at a speed of 0.
        heading: Number.isNaN(coords.heading) ? null : coords.heading,
        speed: coords.speed,
        at: answer.timestamp,
      };
      setState({ status: "known", position });
      if (!answered) {
        answered = true;
        request.resolve(position);
      }
      tell(position);
    };

    const bad = (error: GeolocationPositionError) => {
      if (open.current !== request || gone.current) return;
      const status: PositionStatus =
        error.code === 1 ? "refused" : error.code === 3 ? "timeout" : "unavailable";
      // A watch that faults keeps the last position: the browser may still find one.
      setState((now) => ({ status, position: now.position }));
      if (!answered) {
        answered = true;
        request.resolve(null);
      }
      // A watch goes on, so that a fault now doesn't end it for good.
      if (request.watch === null) open.current = null;
    };

    if (watch) request.watch = geo.watchPosition(good, bad, settings);
    else geo.getCurrentPosition(good, bad, settings);
    return promise;
  });

  const stop = useStableCallback((): void => {
    const request = open.current;
    open.current = null;
    if (request) {
      const geo = browser();
      if (request.watch !== null && geo) geo.clearWatch(request.watch);
      request.resolve(null);
    }
    setState((now) => ({ status: now.position ? "known" : "idle", position: now.position }));
  });

  return { status: state.status, position: state.position, ask, stop };
}
