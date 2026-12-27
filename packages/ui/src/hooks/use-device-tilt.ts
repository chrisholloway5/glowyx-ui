"use client";

import { useEffect, useInsertionEffect, useState } from "react";
import { useStore } from "../lib/use-store.js";

/**
 * `asking`: somebody is being asked, or the first word of the sensor is awaited. `unavailable`: there
 * is no sensor, or the page came without HTTPS.
 */
export type DeviceTiltStatus = "idle" | "asking" | "on" | "refused" | "unavailable";

/** How the device is held, in degrees, as somebody sees it who looks at the page. */
export interface DeviceTilt {
  /** 0 when it lies flat, 90 when it stands upright, less than 0 when its top points down. */
  front: number;
  /** Over 0 when its right side is lower, under 0 when its left side is. */
  side: number;
  /**
   * Which way it is turned, from 0 to 360, more when it is turned to the left. Where 0 is differs, so
   * only a change says something.
   */
  turn: number | null;
}

export interface UseDeviceTiltOptions {
  /** Called at each word of the sensor, about 60 times a second. */
  onTilt?: ((tilt: DeviceTilt) => void) | undefined;
  /** Called when the device is shaken there, back and there again, once a second at most. */
  onShake?: (() => void) | undefined;
  /** How hard a shake is, in metres per second squared. Default `15`. */
  shakeAt?: number | undefined;
}

export interface UseDeviceTiltReturn {
  status: DeviceTiltStatus;
  /**
   * How it is held now. `null` before the first word. Stays after `stop()`. A component that doesn't
   * read it isn't drawn for it.
   */
  tilt: DeviceTilt | null;
  /** Begins to listen. Call it in a press: some phones ask people first. Whether it hears something. */
  start: () => Promise<boolean>;
  /** Listens no more. */
  stop: () => void;
}

interface Snapshot {
  status: DeviceTiltStatus;
  tilt: DeviceTilt | null;
}

const IDLE: Snapshot = { status: "idle", tilt: null };
const onServer = () => IDLE;

/** A computer without a sensor may say nothing at all, so this long is waited for the first word. */
const PATIENCE = 1000;
const BETWEEN_SHAKES = 1000;
/** A shake goes there, back and there again within this time. One knock, such as on a table, is none. */
const WAYS = 3;
const SHAKE = 1000;
const GRAVITY = 9.81;

/** A tenth of a degree is enough, and a phone on a table draws nothing anew. Adding 0 turns -0 into 0. */
const round = (degrees: number) => Math.round(degrees * 10) / 10 + 0;

/** The sensor speaks of the device. A page that is turned with it has its top somewhere else. */
function tiltOf({ alpha, beta, gamma }: DeviceOrientationEvent): DeviceTilt | undefined {
  // Without a sensor some browsers send one event with nothing in it.
  if (typeof beta !== "number" || typeof gamma !== "number") return undefined;
  const angle = window.screen.orientation?.angle ?? 0;
  const [front, side] =
    angle === 90
      ? [-gamma, beta]
      : angle === 180
        ? [-beta, -gamma]
        : angle === 270
          ? [gamma, -beta]
          : [beta, gamma];
  return {
    front: round(front),
    side: round(side),
    turn: typeof alpha === "number" ? round(alpha) : null,
  };
}

type Force = readonly [number, number, number];

const forceOf = (force: DeviceMotionEventAcceleration | null): Force | undefined =>
  typeof force?.x === "number" ? [force.x, force.y ?? 0, force.z ?? 0] : undefined;

/** Which way the device is moved, and how hard. One without a gyroscope can't take its weight off by itself. */
function moveOf({ acceleration, accelerationIncludingGravity }: DeviceMotionEvent) {
  const own = forceOf(acceleration);
  const force = own ?? forceOf(accelerationIncludingGravity);
  if (!force) return undefined;
  return { force, size: Math.abs(Math.hypot(...force) - (own ? 0 : GRAVITY)) };
}

const isOpposite = (a: Force, b: Force) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] < 0;

/** What iPhones, and Chrome since 152, have beside the event: the question has to be asked in a press. */
type Asks = { requestPermission?: () => Promise<string> };

/** Outside of React, since the sensor speaks far more often than a page is drawn. */
function createTilt() {
  let options: UseDeviceTiltOptions = {};
  let now = IDLE;
  let newest: DeviceTilt | null = null;
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastShake = Number.NEGATIVE_INFINITY;
  /** The shake that has begun: since when, how many ways it went, and the last of them. */
  let shake: { since: number; ways: number; force: Force } | undefined;
  /** Whether the component reads `tilt`, and so has to be drawn for it. */
  let isRead = false;
  let isGone = false;
  let isHearing = false;
  let hearsShakes = false;
  let asked: { answer: Promise<boolean>; settle: (isOn: boolean) => void } | undefined;
  const listeners = new Set<() => void>();

  const set = (status: DeviceTiltStatus, tilt = now.tilt) => {
    now = { status, tilt };
    for (const listener of listeners) listener();
  };

  const settle = (isOn: boolean) => {
    clearTimeout(timer);
    asked?.settle(isOn);
    asked = undefined;
  };

  const show = () => {
    frame = 0;
    if (now.status !== "on") return set("on", newest);
    const { tilt } = now;
    if (newest?.front === tilt?.front && newest?.side === tilt?.side && newest?.turn === tilt?.turn)
      return;
    if (isRead) set("on", newest);
    else now.tilt = newest;
  };

  const onOrientation = (event: DeviceOrientationEvent) => {
    const tilt = tiltOf(event);
    if (!tilt) {
      if (asked) end("unavailable");
      return;
    }
    newest = tilt;
    if (asked) {
      show();
      settle(true);
    } else {
      frame ||= requestAnimationFrame(show);
    }
    options.onTilt?.(tilt);
  };

  const onMotion = (event: DeviceMotionEvent) => {
    const at = event.timeStamp;
    const move = moveOf(event);
    if (!move || move.size <= (options.shakeAt ?? 15) || at - lastShake < BETWEEN_SHAKES) return;
    const { force } = move;
    if (!shake || at - shake.since > SHAKE) shake = { since: at, ways: 1, force };
    else if (isOpposite(shake.force, force)) shake = { ...shake, ways: shake.ways + 1, force };
    if (shake.ways < WAYS) return;
    shake = undefined;
    lastShake = at;
    options.onShake?.();
  };

  /** Shakes come on an event of their own, which is heard only when somebody wants to know. */
  const hearShakes = () => {
    const wants = isHearing && options.onShake !== undefined;
    if (wants === hearsShakes) return;
    hearsShakes = wants;
    if (wants) window.addEventListener("devicemotion", onMotion);
    else window.removeEventListener("devicemotion", onMotion);
  };

  const hear = () => {
    isHearing = true;
    window.addEventListener("deviceorientation", onOrientation);
    hearShakes();
    timer = setTimeout(() => end("unavailable"), PATIENCE);
  };

  const end = (status: DeviceTiltStatus) => {
    cancelAnimationFrame(frame);
    frame = 0;
    isHearing = false;
    window.removeEventListener("deviceorientation", onOrientation);
    hearShakes();
    settle(false);
    if (now.status !== status) set(status);
  };

  const start = () => {
    if (isGone) return Promise.resolve(false);
    if (isHearing && !asked) return Promise.resolve(true);
    if (asked) return asked.answer;
    const Sensor = window.DeviceOrientationEvent as Asks | undefined;
    if (!Sensor || !window.isSecureContext) {
      end("unavailable");
      return Promise.resolve(false);
    }
    let settleAnswer: (isOn: boolean) => void = () => {};
    const answer = new Promise<boolean>((resolve) => {
      settleAnswer = resolve;
    });
    const mine = { answer, settle: settleAnswer };
    asked = mine;
    set("asking");
    if (!Sensor.requestPermission) {
      hear();
      return answer;
    }
    Sensor.requestPermission().then(
      (word) => {
        // Stopped while people were being asked, and maybe begun anew.
        if (asked !== mine) return;
        if (word === "granted") hear();
        else end("refused");
      },
      () => {
        if (asked === mine) end("refused");
      },
    );
    return answer;
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    read: () => now,
    tilt() {
      isRead = true;
      return now.tilt;
    },
    use(next: UseDeviceTiltOptions) {
      options = next;
      hearShakes();
    },
    start,
    stop: () => end("idle"),
    /** Returns what ends it when the component goes. */
    live() {
      isGone = false;
      return () => {
        isGone = true;
        end("idle");
      };
    },
  };
}

/**
 * How a phone or a tablet is held, and whether it is shaken. Nothing is heard before `start()`.
 * `front` and `side` go with the page: they stay right when the phone is turned on its side.
 */
export function useDeviceTilt(options: UseDeviceTiltOptions = {}): UseDeviceTiltReturn {
  const [device] = useState(createTilt);
  const { status } = useStore(device.subscribe, () => device.read(), onServer);

  useInsertionEffect(() => device.use(options));
  useEffect(() => device.live(), [device]);

  return {
    status,
    // Only who reads it is drawn for it.
    get tilt() {
      return device.tilt();
    },
    start: device.start,
    stop: device.stop,
  };
}
