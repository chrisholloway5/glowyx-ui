"use client";

import { cn } from "cn";
import {
  CameraIcon,
  CameraOffIcon,
  FlashlightIcon,
  ImageUpIcon,
  SwitchCameraIcon,
  XIcon,
} from "lucide-react";
import {
  type ChangeEvent,
  forwardRef,
  type ReactNode,
  type RefCallback,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAnnounce } from "../../hooks/use-announce.js";
import { useControllableState } from "../../hooks/use-controllable-state.js";
import { useFocusHandover } from "../../hooks/use-focus-handover.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useIsomorphicLayoutEffect } from "../../hooks/use-isomorphic-layout-effect.js";
import { useMergedRefs } from "../../hooks/use-merged-refs.js";
import { useObjectUrl } from "../../hooks/use-object-url.js";
import { type PartProps, usePart } from "../../hooks/use-part.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import type { Box } from "../../lib/box-geometry.js";
import { loadBitmap } from "../../lib/image-export.js";
import { Button } from "./button.js";
import { FormValue, type FormValueField } from "./form-value.js";
import { IconButton, IconToggle } from "./icon-button.js";
import { Spinner } from "./spinner.js";

export type CameraStatus = "idle" | "asking" | "live" | "error";

/**
 * Why there is no picture. `"denied"`: the person or the browser said no. `"no-device"`: there is no
 * camera. `"in-use"`: another program has it. `"unsupported"`: the browser can't, or the page has no
 * HTTPS. `"lost"`: it was live and has gone. `"failed"`: anything else.
 */
export type CameraError = "denied" | "no-device" | "in-use" | "unsupported" | "lost" | "failed";

export interface UseCameraOptions {
  /** Which way the camera looks: at the person, or away from them. Default `"user"`. */
  facing?: "user" | "environment" | undefined;
  /** One certain camera, by its id from `devices`. It comes before `facing`. */
  deviceId?: string | undefined;
}

interface CameraCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CameraPhotoOptions {
  /** The part to keep, in pixels of the camera's own picture, or a function of its size. Default: all of it. */
  crop?: CameraCrop | ((width: number, height: number) => CameraCrop) | undefined;
  /** Default `"image/jpeg"`. What the browser can't write becomes a JPEG too. */
  type?: string | undefined;
  /** From 0 to 1, for JPEG and WebP. Default `0.9`. */
  quality?: number | undefined;
  /** The longer side has no more pixels than this. Default `1920`. */
  maxSide?: number | undefined;
}

interface CameraAnswers {
  status: CameraStatus;
  /** Why the status is `"error"`, else `null`. */
  error: CameraError | null;
  /** The camera's picture while it is live. */
  stream: MediaStream | null;
  /** All cameras, once one was live: before that the browser doesn't name them. */
  devices: readonly MediaDeviceInfo[];
  /** Whether the camera's light is on. `null` for a camera without one. */
  torch: boolean | null;
}

export interface UseCameraReturn extends CameraAnswers {
  /** Asks for the camera. Does nothing while it asks or is live. */
  start: () => void;
  /** Turns the camera off. Also clears an error. */
  stop: () => void;
  /**
   * A photo of what the camera sees now, never mirrored. Needs `videoRef` on a video. Rejects when the
   * camera isn't live, or stops before its first picture.
   */
  takePhoto: (options?: CameraPhotoOptions) => Promise<File>;
  /** Turns the light on or off, if the camera has one. */
  setTorch: (on: boolean) => void;
  /** Goes on the `<video>` that shows the camera, and gives it all it needs to play. */
  videoRef: RefCallback<HTMLVideoElement>;
}

const off: CameraAnswers = { status: "idle", error: null, stream: null, devices: [], torch: null };

/** The names a browser gives to what went wrong. */
const reasons: Record<string, CameraError> = {
  NotAllowedError: "denied",
  SecurityError: "denied",
  NotFoundError: "no-device",
  OverconstrainedError: "no-device",
  NotReadableError: "in-use",
  AbortError: "in-use",
};

/** How long a camera stays on in a tab that nobody sees, in milliseconds. */
const REST = 30_000;

const trackOf = (stream: MediaStream | null) => stream?.getVideoTracks()[0];

/** One use of the camera, from the question for it to its end. */
interface CameraSession {
  end: AbortController;
  stream?: MediaStream | undefined;
}

function createCamera(publish: (answers: CameraAnswers) => void) {
  let wanted: UseCameraOptions = {};
  let session: CameraSession | null = null;
  let video: HTMLVideoElement | null = null;
  let answers = off;
  let gone = false;

  const show = () => {
    if (!video || video.srcObject === answers.stream) return;
    // Without both of these an iPhone opens the video over the whole screen, or shows black.
    video.muted = true;
    video.playsInline = true;
    video.srcObject = answers.stream;
    // It rejects when the next stream comes before this one has played.
    if (answers.stream) video.play()?.catch(() => {});
  };
  const say = (change: Partial<CameraAnswers>) => {
    answers = { ...answers, ...change };
    show();
    publish(answers);
  };
  const drop = () => {
    session?.end.abort();
    for (const track of session?.stream?.getTracks() ?? []) track.stop();
    session = null;
  };
  const fail = (error: CameraError) => {
    drop();
    say({ ...off, status: "error", error });
  };

  const ask = async (own: CameraSession) => {
    const { deviceId, facing = "user" } = wanted;
    const { signal } = own.end;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: { ideal: facing } }),
          width: { ideal: 1920 },
          height: { ideal: 1440 },
        },
      });
      // Nobody else would turn it off when the answer comes too late.
      if (signal.aborted) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      own.stream = stream;
      const track = trackOf(stream);
      track?.addEventListener("ended", () => fail("lost"), { signal });
      say({ status: "live", stream });

      const all = await navigator.mediaDevices.enumerateDevices().catch(() => []);
      if (signal.aborted) return;
      const { torch } = (track?.getCapabilities?.() ?? {}) as { torch?: boolean };
      say({
        devices: all.filter(({ kind }) => kind === "videoinput"),
        torch: torch ? false : null,
      });
    } catch (error) {
      if (!signal.aborted) fail(reasons[(error as DOMException)?.name] ?? "failed");
    }
  };

  const api = {
    set(next: UseCameraOptions) {
      const isOther = next.facing !== wanted.facing || next.deviceId !== wanted.deviceId;
      wanted = next;
      if (!isOther || !session) return;
      // The old one first: a phone can't have two open.
      drop();
      api.start();
    },
    start() {
      if (gone || session) return;
      // A page without HTTPS has no mediaDevices.
      if (!navigator.mediaDevices?.getUserMedia) {
        fail("unsupported");
        return;
      }
      session = { end: new AbortController() };
      // The other cameras stay known, so that a switch from one to the next can be told from a start.
      say({ ...off, status: "asking", devices: answers.devices });
      ask(session);
    },
    stop() {
      drop();
      if (answers.status !== "idle") say(off);
    },
    async takePhoto(options?: CameraPhotoOptions) {
      const own = session;
      const element = video;
      if (!own?.stream || !element) {
        throw new Error(
          "Glowyx UI: takePhoto needs a camera that is live, and useCamera's videoRef on a <video>.",
        );
      }
      if (element.readyState < 2) await firstPicture(element, own.end.signal);
      const { videoWidth: width, videoHeight: height } = element;
      return photoOf(element, { x: 0, y: 0, width, height }, "photo", options);
    },
    setTorch(on: boolean) {
      const own = session;
      if (!own || answers.torch === null) return;
      trackOf(own.stream ?? null)
        ?.applyConstraints({ advanced: [{ torch: on } as MediaTrackConstraintSet] })
        .then(
          () => {
            if (session === own) say({ torch: on });
          },
          () => {},
        );
    },
    videoRef(element: HTMLVideoElement | null) {
      if (video && !element) video.srcObject = null;
      video = element;
      show();
    },
    /** The component is there. Returns what turns the camera off without a word to anybody. */
    mount() {
      gone = false;
      // React keeps the state of what it only hides (Activity). The camera is off by then.
      publish(answers);
      let timer: ReturnType<typeof setTimeout> | undefined;
      const onVisible = () => {
        clearTimeout(timer);
        if (document.visibilityState === "hidden" && session) timer = setTimeout(api.stop, REST);
      };
      document.addEventListener("visibilitychange", onVisible);
      return () => {
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", onVisible);
        gone = true;
        drop();
        answers = off;
      };
    },
  };
  return api;
}

function firstPicture(video: HTMLVideoElement, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    video.addEventListener("loadeddata", () => resolve(), { once: true, signal });
    signal.addEventListener("abort", () =>
      reject(new DOMException("The camera was turned off.", "AbortError")),
    );
  });
}

/** Cuts a part out of a picture, makes it smaller if it has to be, and writes a file. */
async function photoOf(
  source: CanvasImageSource,
  whole: Box,
  name: string,
  options: CameraPhotoOptions = {},
): Promise<File> {
  const { crop: part = whole, type = "image/jpeg", quality = 0.9, maxSide = 1920 } = options;
  const crop = typeof part === "function" ? part(whole.width, whole.height) : part;
  const smaller = Math.min(1, maxSide / Math.max(crop.width, crop.height));
  const canvas = document.createElement("canvas");
  const width = Math.max(1, Math.round(crop.width * smaller));
  const height = Math.max(1, Math.round(crop.height * smaller));
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  try {
    if (!context) throw new Error("Glowyx UI: this browser has no 2D canvas left for the photo.");
    const write = (type: string) => {
      if (type === "image/jpeg") {
        // It has no transparency, and a chosen drawing would get a black ground.
        context.globalCompositeOperation = "destination-over";
        context.fillStyle = "#fff";
        context.fillRect(0, 0, width, height);
      }
      return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
    };
    context.imageSmoothingQuality = "high";
    context.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height);
    let blob = await write(type);
    // A type the browser can't write becomes a PNG, ten times as large for a photo.
    if (blob && blob.type !== type) blob = await write("image/jpeg");
    if (!blob) throw new Error("Glowyx UI: the browser made no file of the photo.");
    const ending = blob.type === "image/jpeg" ? "jpg" : blob.type.replace("image/", "");
    return new File([blob], `${name}.${ending}`, { type: blob.type });
  } finally {
    // An iPhone soon runs out of what canvases may take together.
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * The device's camera, for a look of your own or to read its picture, as a scanner of codes does. It is
 * asked for when `start` is called and not before. It is off again after `stop` and an error, when the
 * component goes, and after 30 seconds in a tab that nobody sees.
 */
export function useCamera({ facing = "user", deviceId }: UseCameraOptions = {}): UseCameraReturn {
  const [answers, setAnswers] = useState<CameraAnswers>(off);
  const [camera] = useState(() => createCamera(setAnswers));

  useEffect(() => {
    camera.set({ facing, deviceId });
  }, [camera, facing, deviceId]);
  useEffect(() => camera.mount(), [camera]);

  const { start, stop, takePhoto, setTorch, videoRef } = camera;
  return { ...answers, start, stop, takePhoto, setTorch, videoRef };
}

/** Every word the component writes or says. */
export interface CameraCaptureLabels {
  /** The name of the whole, outside of a Field. Default "Camera". */
  camera: string;
  /** The name of the moving picture. Default "Camera preview". */
  preview: string;
  /** Before the camera is on. Default "Take a photo with this device". */
  intro: string;
  /** Default "Start camera". */
  start: string;
  /** While the browser asks. */
  asking: string;
  /** Default "Take photo". */
  shutter: string;
  /** Said when a countdown begins: "Photo in 3 seconds". */
  countdown: (seconds: number) => string;
  /** Breaks a countdown off. Default "Cancel". */
  cancel: string;
  /** Said when there is a photo to look at. Default "Photo taken". */
  taken: string;
  /** The words for the photo itself. Default "Your photo". */
  photo: string;
  /** Default "Use photo" and "Take again". */
  use: string;
  retake: string;
  /** Default "Remove". */
  remove: string;
  /** Default "Switch camera". */
  switchCamera: string;
  /** Default "Light". */
  torch: string;
  /** Default "Choose a file". */
  file: string;
  /** Default "Try again". */
  retry: string;
  /** What to do, for each guide. */
  faceGuide: string;
  documentGuide: string;
  squareGuide: string;
  /** Why there is no camera, and what to do about it. */
  denied: string;
  noDevice: string;
  inUse: string;
  unsupported: string;
  lost: string;
  failed: string;
  /** A chosen file that is no picture, or one the browser can't show. */
  unreadable: string;
}

const english: CameraCaptureLabels = {
  camera: "Camera",
  preview: "Camera preview",
  intro: "Take a photo with this device",
  start: "Start camera",
  asking: "Your browser may ask if this page can use the camera.",
  shutter: "Take photo",
  countdown: (seconds) => `Photo in ${seconds} seconds`,
  cancel: "Cancel",
  taken: "Photo taken",
  photo: "Your photo",
  use: "Use photo",
  retake: "Take again",
  remove: "Remove",
  switchCamera: "Switch camera",
  torch: "Light",
  file: "Choose a file",
  retry: "Try again",
  faceGuide: "Fit your face in the oval.",
  documentGuide: "Lay it on a dark surface and fit it in the frame.",
  squareGuide: "Keep what matters in the square.",
  denied:
    "This page may not use the camera. Allow it in your browser’s settings for this site, then try again.",
  noDevice: "No camera was found. Connect one and try again, or choose a file.",
  inUse: "Another app is using the camera. Close it, then try again.",
  unsupported: "The camera can’t be used on this page. Choose a file instead.",
  lost: "The camera was disconnected. Connect it and try again.",
  failed: "The camera didn’t work. Try again, or choose a file.",
  unreadable: "This file can’t be shown. Choose a JPEG, PNG or WebP picture.",
};

const errorLabels = {
  denied: "denied",
  "no-device": "noDevice",
  "in-use": "inUse",
  unsupported: "unsupported",
  lost: "lost",
  failed: "failed",
} as const satisfies Record<CameraError, keyof CameraCaptureLabels>;

export type CameraGuide = "none" | "face" | "document" | "square";

const guideLabels = {
  face: "faceGuide",
  document: "documentGuide",
  square: "squareGuide",
} as const satisfies Record<Exclude<CameraGuide, "none">, keyof CameraCaptureLabels>;

/** The window of a guide in the middle of a picture. A page lies the way the picture does. */
function windowOf(guide: Exclude<CameraGuide, "none">, width: number, height: number): Box {
  const paper = width >= height ? Math.SQRT2 : Math.SQRT1_2;
  const ratio = { face: 3 / 4, document: paper, square: 1 }[guide];
  const w = Math.min(width, height * ratio) * (guide === "face" ? 0.78 : 0.86);
  const h = w / ratio;
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
}

/** How much more than the window is kept: a hand is never quite still. */
const MARGIN = 1.12;

/** What is kept of a photo: the window and the same margin on all sides, so that it keeps its shape. */
function keptOf(guide: CameraGuide, width: number, height: number): Box {
  if (guide === "none") return { x: 0, y: 0, width, height };
  const inner = windowOf(guide, width, height);
  const more = Math.min(MARGIN, width / inner.width, height / inner.height);
  const [w, h] = [Math.round(inner.width * more), Math.round(inner.height * more)];
  return { x: Math.round((width - w) / 2), y: Math.round((height - h) / 2), width: w, height: h };
}

export interface CameraCaptureOwnProps {
  /** The photo. `null` for none. */
  value?: File | null | undefined;
  /** Default `null`. */
  defaultValue?: File | null | undefined;
  /**
   * Called with a photo once somebody has chosen to use it, and with `null` when it is taken away. Leave
   * `value` at `null` and the camera goes on, for the next one.
   */
  onValueChange?: ((photo: File | null) => void) | undefined;
  /** Which way the camera looks: at the person, or away from them. */
  facing?: "user" | "environment" | undefined;
  /** Default `"user"`. */
  defaultFacing?: "user" | "environment" | undefined;
  onFacingChange?: ((facing: "user" | "environment") => void) | undefined;
  /**
   * A window over the picture to fit something in. The photo is cut to it, with a small margin. Default
   * `"none"`.
   */
  guide?: CameraGuide | undefined;
  /**
   * Shows the preview as a mirror does. The photo never is one, or writing would read backwards.
   * Default: for a camera that looks at the person.
   */
  mirror?: boolean | undefined;
  /** How the file is written. Default a JPEG of at most 1920 pixels on its longer side, at `0.9`. */
  output?: Omit<CameraPhotoOptions, "crop"> | undefined;
  /** Seconds from the press to the photo. Default `0`. */
  countdown?: 0 | 3 | 10 | undefined;
  /**
   * A camera from your own `useCamera`, to read its picture or to steer it from outside. Give that one
   * the `facing`, and change it in `onFacingChange`: without that nobody is offered another camera.
   */
  camera?: UseCameraReturn | undefined;
  /**
   * What stands beside the button that starts the camera, for people without one. Default a button that
   * takes a file, which opens the camera app on a phone where this camera can't be used. `null` for
   * nothing.
   */
  fallback?: ReactNode | undefined;
  /** Sends the photo as a file under this name. */
  name?: string | undefined;
  /** Default `false`. */
  required?: boolean | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /** The id of a form that isn't around it. */
  form?: string | undefined;
  /** The words, for another language. */
  labels?: Partial<CameraCaptureLabels> | undefined;
}

export type CameraCaptureProps = CameraCaptureOwnProps &
  Omit<PartProps<"div">, "children" | keyof CameraCaptureOwnProps>;

/** The input right after the root, from FormValue, and the one behind it that a name adds. */
function inputsOf(root: Element | null) {
  const checked = root?.nextElementSibling as HTMLInputElement | null | undefined;
  const sent = checked?.nextElementSibling;
  return {
    form: checked?.form,
    name: sent?.matches("input[type=hidden]") ? (sent as HTMLInputElement).name : undefined,
  };
}

type View = "idle" | "live" | "review" | "chosen" | "error";

type CameraRootProps = PartProps<"div"> & {
  view: View;
  field: FormValueField;
  /** Turns the camera off. */
  stop: () => void;
};

/** The element around it all. Whether it is disabled is known only inside of its Field. */
const CameraRoot = forwardRef<HTMLElement, CameraRootProps>(function CameraRoot(
  { view, field, stop, ...props },
  ref,
) {
  const { disabled, invalid, onFocus, onBlur } = field;
  useEffect(() => {
    if (disabled) stop();
  }, [disabled, stop]);
  return usePart(
    "div",
    "camera-capture",
    // Dark in a light page too, as a camera is: what is around a picture must not outshine it.
    "dark relative isolate flex w-full min-w-0 flex-col overflow-clip rounded-(--glowyx-camera-capture-radius,--theme(--radius-xl)) border border-border bg-background text-foreground data-invalid:border-destructive data-invalid:ring-1 data-invalid:ring-destructive forced-colors:data-invalid:border-dashed",
    props,
    ref,
    {
      role: "group",
      id: field.id,
      "aria-labelledby": props["aria-label"] ? undefined : field["aria-labelledby"],
      "aria-describedby": field["aria-describedby"],
      "data-view": view,
      "data-disabled": disabled ? "" : undefined,
      "data-invalid": invalid ? "" : undefined,
      onFocus,
      onBlur,
    },
  );
});

/** The window that something has to fit in, over a picture of this shape. */
function Guide({
  guide,
  frame,
}: {
  guide: Exclude<CameraGuide, "none">;
  frame: { width: number; height: number };
}) {
  const { x, y, width, height } = windowOf(guide, frame.width, frame.height);
  const percent = (part: number, whole: number) => `${Number(((part / whole) * 100).toFixed(3))}%`;
  return (
    <span
      aria-hidden="true"
      data-slot="camera-capture-guide"
      className={cn(
        "pointer-events-none absolute forced-color-adjust-none [box-shadow:0_0_0_100vmax_rgb(0_0_0/0.5)]",
        "after:absolute after:inset-0 after:rounded-[inherit] after:[box-shadow:0_0_0_1.5px_white,0_0_0_2.5px_rgb(0_0_0/0.5)]",
        guide === "face" ? "rounded-[50%]" : "rounded-lg",
      )}
      style={{
        left: percent(x, frame.width),
        top: percent(y, frame.height),
        width: percent(width, frame.width),
        height: percent(height, frame.height),
      }}
    />
  );
}

const iconClasses =
  "flex size-14 items-center justify-center rounded-full bg-white/10 forced-colors:border [&_svg]:size-6";

/**
 * Takes a photo with the device's camera: a preview, a guide, a look at the result and another try. The
 * camera is asked for when somebody presses the button, and is off as soon as a photo is used. Whoever
 * has no camera, or doesn't want to share it, chooses a file.
 */
export const CameraCapture = forwardRef<HTMLElement, CameraCaptureProps>(function CameraCapture(
  {
    value: valueProp,
    defaultValue = null,
    onValueChange,
    facing: facingProp,
    defaultFacing = "user",
    onFacingChange,
    guide = "none",
    mirror,
    output,
    countdown = 0,
    camera: cameraProp,
    fallback,
    name,
    required,
    disabled: disabledProp,
    form,
    labels: ownLabels,
    ...props
  },
  forwardedRef,
) {
  const labels = { ...english, ...ownLabels };
  const root = useRef<HTMLElement>(null);
  /** The button that goes on from here: it gets the focus of the one before it. */
  const main = useRef<HTMLElement>(null);
  const chooser = useRef<HTMLInputElement>(null);
  const merged = useMergedRefs<HTMLElement>(forwardedRef, root);
  const { key, ref } = useFormReset<HTMLElement>(merged);
  const [value, setOwnValue] = useResetValue(key, valueProp, defaultValue);
  const setValue = (next: File | null) => {
    setOwnValue(next);
    onValueChange?.(next);
  };

  const [facing, setFacing] = useControllableState<"user" | "environment">({
    value: facingProp,
    defaultValue: defaultFacing,
    onValueChange: onFacingChange,
    name: "facing",
  });
  // A computer's cameras don't say which way they look, so there they take turns.
  const [device, setDevice] = useState<{ id: string; facing: string } | null>(null);
  const own = useCamera({
    facing,
    deviceId: device?.facing === facing ? device.id : undefined,
  });
  const camera = cameraProp ?? own;
  const { status, stream, devices, start, stop, takePhoto } = camera;
  // The chosen one may have been pulled out, and the next try would ask for it again and again.
  if (device && status === "error") setDevice(null);

  /** Taken or chosen, but not used yet. */
  const [draft, setDraft] = useState<{ file: File; isTaken: boolean } | null>(null);
  const [problem, setProblem] = useState<"failed" | "unreadable" | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const [began, setBegan] = useState(key);
  if (began !== key) {
    setBegan(key);
    setDraft(null);
    setProblem(null);
  }

  const isSwitching = status === "asking" && devices.length > 0;
  const view: View = draft
    ? "review"
    : value
      ? "chosen"
      : status === "live" || isSwitching
        ? "live"
        : status === "error"
          ? "error"
          : "idle";

  const { announce, region } = useAnnounce({ delay: 100 });
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const videoRef = useMergedRefs<HTMLVideoElement>(camera.videoRef, setVideo);
  /** The size of the camera's picture. It changes when a phone is turned. */
  const [frame, setFrame] = useState<{ width: number; height: number } | null>(null);
  useEffect(() => {
    if (!video) return;
    const measure = () => {
      const { videoWidth: width, videoHeight: height } = video;
      if (width > 0 && height > 0) setFrame({ width, height });
    };
    measure();
    video.addEventListener("loadedmetadata", measure);
    video.addEventListener("resize", measure);
    return () => {
      video.removeEventListener("loadedmetadata", measure);
      video.removeEventListener("resize", measure);
    };
  }, [video]);

  // The camera rests while somebody looks at the photo, and is off once it is used.
  const hasDraft = draft !== null;
  useEffect(() => {
    if (!video) return;
    if (hasDraft) video.pause();
    else if (video.srcObject) video.play()?.catch(() => {});
  }, [video, hasDraft]);
  const isOn = status === "live" || status === "asking";
  useEffect(() => {
    if (isOn && value && !hasDraft) stop();
  }, [isOn, value, hasDraft, stop]);
  // A reset of the form around it, not the first render, and not another camera.
  const stopReset = useStableCallback(stop);
  useEffect(() => {
    if (key > 0) stopReset();
  }, [key, stopReset]);

  // A dialog that keeps what is in it only hides it.
  const stopHidden = useStableCallback(() => {
    if (isOn && root.current?.getClientRects().length === 0) stop();
  });
  useEffect(() => {
    if (!root.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(stopHidden);
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [stopHidden]);

  // The focus goes on with the work. By hand after a press, as Safari gives no button the focus then.
  const moves = useRef(false);
  useFocusHandover(root, view, () => main.current);
  useIsomorphicLayoutEffect(() => {
    if (moves.current) main.current?.focus();
    moves.current = false;
  }, [view]);

  const { error } = camera;
  const errorText = error && labels[errorLabels[error]];
  const problemText = problem && labels[problem];
  const said = view === "error" ? errorText : problemText;
  useEffect(() => {
    if (said) announce(said);
  }, [said, announce]);

  const working = useRef(false);
  const take = useStableCallback(async () => {
    if (working.current) return;
    working.current = true;
    setProblem(null);
    try {
      // The size is known only with the first picture, for which the hook waits.
      const crop = (width: number, height: number) => keptOf(guide, width, height);
      const file = await takePhoto({ ...output, crop });
      moves.current = true;
      setDraft({ file, isTaken: true });
      announce(labels.taken);
    } catch (error) {
      // Turned off meanwhile: the page shows that already.
      if ((error as Error)?.name !== "AbortError") setProblem("failed");
    } finally {
      working.current = false;
    }
  });

  const isLive = view === "live" && status === "live";
  if (count !== null && !isLive) setCount(null);
  useEffect(() => {
    if (count === null) return;
    // The start is said in a sentence, below.
    if (count <= 3 && count < countdown) announce(String(count));
    const timer = setTimeout(() => {
      setCount(count > 1 ? count - 1 : null);
      if (count === 1) take();
    }, 1000);
    return () => clearTimeout(timer);
  }, [count, countdown, take, announce]);
  const onShutter = () => {
    if (count !== null) {
      setCount(null);
      announce("");
    } else if (countdown > 0) {
      setCount(countdown);
      announce(labels.countdown(countdown));
    } else take();
  };
  const onUse = () => {
    if (!draft) return;
    moves.current = true;
    setDraft(null);
    setValue(draft.file);
  };
  const onRetake = () => {
    moves.current = true;
    setProblem(null);
    setDraft(null);
    if (value && !draft) setValue(null);
    start();
  };
  const onSwitch = () => {
    const settings = trackOf(stream)?.getSettings?.() ?? {};
    if (settings.facingMode) {
      setDevice(null);
      setFacing((last) => (last === "user" ? "environment" : "user"));
      return;
    }
    const at = devices.findIndex(({ deviceId }) => deviceId === settings.deviceId);
    const next = devices[(at + 1) % devices.length];
    if (next) setDevice({ id: next.deviceId, facing });
  };
  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    // So that the same file can be chosen again.
    event.currentTarget.value = "";
    if (!file) return;
    setProblem(null);
    setCount(null);
    let bitmap: ImageBitmap | undefined;
    try {
      bitmap = await loadBitmap(file);
      const { width, height } = bitmap;
      const title = file.name.replace(/\.[^.]*$/, "") || "photo";
      const made = await photoOf(bitmap, { x: 0, y: 0, width, height }, title, output);
      moves.current = true;
      setDraft({ file: made, isTaken: false });
    } catch {
      setProblem("unreadable");
    } finally {
      bitmap?.close();
    }
  };

  const onFormData = useStableCallback((event: Event) => {
    const { form, name } = inputsOf(root.current);
    if (!value || !name || form !== event.target) return;
    // An input that a script fills can't hold a file in every browser. So the file takes the place of
    // its name while the form is read.
    const { formData } = event as FormDataEvent;
    const all = formData.getAll(name);
    const at = all.indexOf(value.name);
    formData.delete(name);
    all.forEach((each, i) => {
      if (i === at) formData.append(name, value);
      else formData.append(name, each as string);
    });
  });
  useEffect(() => {
    const tree = root.current?.getRootNode() ?? document;
    tree.addEventListener("formdata", onFormData, true);
    return () => tree.removeEventListener("formdata", onFormData, true);
  }, [onFormData]);

  const photo = useObjectUrl(draft?.file ?? value);
  const looks = trackOf(stream)?.getSettings?.().facingMode;
  // Somebody else's camera is switched by them, and they hear only of the side it should look to.
  const isSwitchable =
    devices.length > 1 && (!cameraProp || (!!onFacingChange && (!!looks || isSwitching)));
  const isMirrored = mirror ?? (looks ? looks === "user" : facing === "user");
  const advice = view === "live" && guide !== "none" ? labels[guideLabels[guide]] : undefined;

  const setMain = useCallback((element: HTMLElement | null) => {
    (main as { current: HTMLElement | null }).current = element;
  }, []);

  const draw = (field: FormValueField) => {
    const { disabled } = field;
    const choose =
      fallback === undefined ? (
        <Button
          variant="outline"
          disabled={disabled}
          onClick={() => chooser.current?.click()}
          ref={camera.error === "unsupported" ? setMain : undefined}
        >
          <ImageUpIcon aria-hidden="true" />
          {labels.file}
        </Button>
      ) : (
        fallback
      );

    const isMessage = view === "idle" || view === "error";
    const stage =
      view === "live" || view === "review" ? (
        <div
          data-slot="camera-capture-frame"
          className="relative overflow-hidden"
          // The picture is as large as fits, by CSS alone: nothing to measure in a dialog that still grows.
          style={{
            width: frame
              ? `min(100cqw, ${Number(((100 * frame.width) / frame.height).toFixed(4))}cqh)`
              : "100cqw",
            aspectRatio: frame ? frame.width / frame.height : "4 / 3",
          }}
        >
          <video
            ref={videoRef}
            data-slot="camera-capture-video"
            aria-label={labels.preview}
            aria-hidden={view === "review" || undefined}
            // Firefox stops at every video with Tab.
            tabIndex={-1}
            muted
            autoPlay
            playsInline
            className={cn(
              "absolute inset-0 size-full object-cover",
              isMirrored && "-scale-x-100",
              view === "review" && "invisible",
            )}
          />
          {view === "live" && guide !== "none" ? (
            <Guide guide={guide} frame={frame ?? { width: 4, height: 3 }} />
          ) : null}
          {count ? (
            <span
              aria-hidden="true"
              data-slot="camera-capture-count"
              className="absolute inset-0 flex items-center justify-center font-semibold text-8xl text-white tabular-nums [text-shadow:0_0_1.5rem_rgb(0_0_0/0.8)]"
            >
              {count}
            </span>
          ) : null}
        </div>
      ) : null;

    return (
      <CameraRoot
        aria-label={field["aria-labelledby"] ? undefined : labels.camera}
        {...props}
        ref={ref}
        view={view}
        field={field}
        stop={stop}
      >
        <div
          data-slot="camera-capture-stage"
          className={cn(
            "relative grid w-full grid-cols-1 place-items-center overflow-hidden bg-black text-white",
            isMessage
              ? // As high as the picture will be, by something in the same cell that has its shape: so a long
                // message in large letters makes it higher.
                "before:col-start-1 before:row-start-1 before:aspect-4/3 before:max-h-(--glowyx-camera-capture-max-height,70svh) before:w-full max-sm:portrait:before:aspect-3/4"
              : "aspect-4/3 max-h-(--glowyx-camera-capture-max-height,70svh) max-sm:portrait:aspect-3/4",
          )}
          style={
            isMessage
              ? undefined
              : {
                  ...(stage && { containerType: "size" }),
                  ...(frame && { aspectRatio: frame.width / frame.height }),
                }
          }
        >
          {stage}
          {isMessage ? (
            <div
              data-slot="camera-capture-message"
              className="col-start-1 row-start-1 flex flex-col items-center gap-4 p-6 text-center text-sm"
            >
              <span data-slot="camera-capture-icon" className={iconClasses} aria-hidden="true">
                {view === "error" ? <CameraOffIcon /> : <CameraIcon />}
              </span>
              <p data-slot="camera-capture-text" className="max-w-xs text-balance">
                {view === "error" ? errorText : status === "asking" ? labels.asking : labels.intro}
              </p>
            </div>
          ) : null}
          {isSwitching && view === "live" ? (
            <span
              aria-hidden="true"
              data-slot="camera-capture-waiting"
              className="absolute inset-0 flex items-center justify-center"
            >
              <Spinner className="size-6" />
            </span>
          ) : null}
          {(view === "review" || view === "chosen") && photo ? (
            <img
              src={photo}
              alt={labels.photo}
              data-slot="camera-capture-photo"
              className="absolute inset-0 size-full object-contain"
            />
          ) : null}
          {draft?.isTaken ? (
            <span
              aria-hidden="true"
              data-slot="camera-capture-flash"
              className="pointer-events-none absolute inset-0 bg-white opacity-0 transition-opacity duration-300 starting:opacity-80 motion-reduce:hidden"
            />
          ) : null}
        </div>
        {problemText || advice ? (
          <p
            data-slot="camera-capture-note"
            className={cn(
              "text-balance px-4 pt-4 text-center text-sm",
              problemText ? "font-medium text-foreground" : "text-muted-foreground",
            )}
          >
            {problemText || advice}
          </p>
        ) : null}
        <div
          data-slot="camera-capture-bar"
          className={cn(
            "min-h-22 items-center gap-2 p-4",
            view === "live" ? "grid grid-cols-[1fr_auto_1fr]" : "flex flex-wrap justify-center",
          )}
        >
          {view === "idle" ? (
            <>
              <Button
                ref={setMain}
                disabled={disabled}
                loading={status === "asking"}
                onClick={start}
              >
                <CameraIcon aria-hidden="true" />
                {labels.start}
              </Button>
              {choose}
            </>
          ) : null}
          {view === "error" ? (
            <>
              {camera.error === "unsupported" ? null : (
                <Button ref={setMain} disabled={disabled} onClick={start}>
                  {labels.retry}
                </Button>
              )}
              {choose}
            </>
          ) : null}
          {view === "live" ? (
            <>
              <span data-slot="camera-capture-side" className="flex">
                {fallback === undefined ? (
                  <IconButton
                    size="lg"
                    label={labels.file}
                    disabled={disabled}
                    onClick={() => chooser.current?.click()}
                  >
                    <ImageUpIcon />
                  </IconButton>
                ) : null}
              </span>
              <button
                ref={setMain as RefCallback<HTMLButtonElement>}
                type="button"
                aria-label={count === null ? labels.shutter : labels.cancel}
                aria-disabled={isSwitching || undefined}
                disabled={disabled}
                onClick={isSwitching ? undefined : onShutter}
                data-slot="camera-capture-shutter"
                className={cn(
                  "group flex size-14 cursor-(--glowyx-cursor-action,pointer) items-center justify-center rounded-full border-4 border-foreground p-1 text-background",
                  "focus-visible:outline-hidden focus-visible:ring-(length:--glowyx-ring-width,3px) focus-visible:ring-ring focus-visible:ring-offset-[length:var(--glowyx-ring-offset,2px)] focus-visible:ring-offset-background",
                  "disabled:cursor-(--glowyx-cursor-disabled,not-allowed) disabled:opacity-50 aria-disabled:cursor-progress aria-disabled:opacity-50",
                )}
              >
                <span
                  data-slot="camera-capture-shutter-disc"
                  className="flex size-full items-center justify-center rounded-full bg-foreground transition-transform duration-150 group-active:scale-90 motion-reduce:transition-none forced-colors:bg-[ButtonText] forced-colors:text-[ButtonFace] [&_svg]:size-6"
                >
                  {count === null ? null : <XIcon aria-hidden="true" />}
                </span>
              </button>
              <span data-slot="camera-capture-side" className="flex justify-end">
                {camera.torch === null ? null : (
                  <IconToggle
                    size="lg"
                    label={labels.torch}
                    disabled={disabled}
                    pressed={camera.torch}
                    onPressedChange={(on) => camera.setTorch(on)}
                  >
                    <FlashlightIcon />
                  </IconToggle>
                )}
                {isSwitchable ? (
                  <IconButton
                    size="lg"
                    label={labels.switchCamera}
                    disabled={disabled}
                    onClick={onSwitch}
                  >
                    <SwitchCameraIcon />
                  </IconButton>
                ) : null}
              </span>
            </>
          ) : null}
          {view === "review" || view === "chosen" ? (
            <Button
              ref={view === "chosen" ? setMain : undefined}
              variant="outline"
              disabled={disabled}
              onClick={onRetake}
            >
              {labels.retake}
            </Button>
          ) : null}
          {view === "review" ? (
            <Button ref={setMain} disabled={disabled} onClick={onUse}>
              {labels.use}
            </Button>
          ) : null}
          {view === "chosen" ? (
            <Button
              variant="ghost"
              disabled={disabled}
              onClick={() => {
                moves.current = true;
                setValue(null);
              }}
            >
              {labels.remove}
            </Button>
          ) : null}
        </div>
        <input
          ref={chooser}
          type="file"
          accept="image/*"
          // On a phone this opens the camera app. Not where the camera works: people want their gallery.
          capture={view === "error" ? facing : undefined}
          hidden
          tabIndex={-1}
          aria-hidden="true"
          form={form}
          disabled={disabled}
          onChange={onFile}
        />
        {region}
      </CameraRoot>
    );
  };

  return (
    <FormValue
      value={value?.name ?? null}
      name={name}
      required={required}
      disabled={disabledProp}
      form={form}
      focusRef={main}
    >
      {draw}
    </FormValue>
  );
});
