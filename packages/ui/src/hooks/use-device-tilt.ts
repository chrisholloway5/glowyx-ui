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
  /** Which way it is turned, from 0 to 360. Where 0 is differs, so only a change says something. */
  turn: number | null;
}

export interface UseDeviceTiltOptions {
  /** Called at each word of the sensor, about 60 times a second, without a render. */
  onTilt?: ((tilt: DeviceTilt) => void) | undefined;
  /** Called when the device is shaken, once a second at most. */
  onShake?: (() => void) | undefined;
  /** How hard a shake is, in metres per second squared. Default `15`. */
  shakeAt?: number | undefined;
}

export interface UseDeviceTiltReturn {
  status: DeviceTiltStatus;
  /** How it is held now. `null` before the first word. Stays after `stop()`. */
  tilt: DeviceTilt | null;
  /** Begins to listen. Call it in a press: an iPhone asks people first. Whether it hears something. */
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

const sizeOf = (force: DeviceMotionEventAcceleration | null) =>
  typeof force?.x === "number" ? Math.hypot(force.x, force.y ?? 0, force.z ?? 0) : undefined;

/** How hard the device is moved. One without a gyroscope can't take its weight off by itself. */
function shakeOf({ acceleration, accelerationIncludingGravity }: DeviceMotionEvent): number {
  return (
    sizeOf(acceleration) ?? Math.abs((sizeOf(accelerationIncludingGravity) ?? GRAVITY) - GRAVITY)
  );
}

/** What an iPhone has beside the event: the question has to be asked in a press. */
type Asks = { requestPermission?: () => Promise<string> };

/** Outside of React, since the sensor speaks far more often than a page is drawn. */
function createTilt() {
  let options: UseDeviceTiltOptions = {};
  let now = IDLE;
  let newest: DeviceTilt | null = null;
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let lastShake = Number.NEGATIVE_INFINITY;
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
    const { tilt } = now;
    if (
      now.status !== "on" ||
      newest?.front !== tilt?.front ||
      newest?.side !== tilt?.side ||
      newest?.turn !== tilt?.turn
    )
      set("on", newest);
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
    if (event.timeStamp - lastShake < BETWEEN_SHAKES) return;
    if (shakeOf(event) <= (options.shakeAt ?? 15)) return;
    lastShake = event.timeStamp;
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
    use(next: UseDeviceTiltOptions) {
      options = next;
      hearShakes();
    },
    start,
    stop: () => end("idle"),
  };
}

/**
 * How a phone or a tablet is held, and whether it is shaken. Nothing is heard before `start()`.
 * `front` and `side` go with the page: they stay right when the phone is turned on its side.
 */
export function useDeviceTilt(options: UseDeviceTiltOptions = {}): UseDeviceTiltReturn {
  const [device] = useState(createTilt);
  const { status, tilt } = useStore(device.subscribe, () => device.read(), onServer);

  useInsertionEffect(() => device.use(options));
  useEffect(() => device.stop, [device]);

  return { status, tilt, start: device.start, stop: device.stop };
}
