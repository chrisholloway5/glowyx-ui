"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { cn } from "cn";
import { MicIcon, MicOffIcon, Volume2Icon, VolumeOffIcon } from "lucide-react";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { useAudioLevel } from "../../hooks/use-audio-level.js";
import { useFormReset, useResetValue } from "../../hooks/use-form-reset.js";
import { useStableCallback } from "../../hooks/use-stable-callback.js";
import { useThemeScope } from "../../hooks/use-theme-scope.js";
import type { FieldSize } from "../../lib/field-styles.js";
import { popupClasses } from "../../lib/popup-styles.js";
import { Button } from "./button.js";
import { FormValue } from "./form-value.js";
import { Select, SelectItem, SelectTrigger, SelectValue } from "./select.js";

/** `"input"` for microphones, `"output"` for speakers and headphones. */
export type AudioDeviceKind = "input" | "output";

export interface AudioDevice {
  /** For `useVoiceRecorder({ deviceId })` or a player's `setSinkId`. `""` is the system's own choice. */
  id: string;
  /** Its name without the maker's code. For the system's choice, the name of the device that is now. */
  label: string;
  /** Whether it is the system's choice, which is always the first. */
  isDefault: boolean;
}

/**
 * Why there are no devices to choose from. `"denied"`: the person or the browser said no.
 * `"no-device"`: nothing is connected. `"in-use"`: another program has the microphone. `"insecure"`:
 * the page has no HTTPS. `"unsupported"`: this browser can't choose one. `"failed"`: anything else.
 */
export type AudioDevicesError =
  "denied" | "no-device" | "in-use" | "insecure" | "unsupported" | "failed";

export interface UseAudioDevicesReturn {
  /** The system's choice, then all others. Empty until their names may be known. */
  devices: readonly AudioDevice[];
  /**
   * Whether the browser tells their names. `"prompt"`: `request` asks for it. `"unknown"` on a server
   * and for a moment after.
   */
  permission: "unknown" | "prompt" | "granted" | "denied";
  /** Why there are none to choose from, else `null`. */
  error: AudioDevicesError | null;
  /** Whether the browser's own question is open. */
  pending: boolean;
  /**
   * Asks for the microphone, which names the speakers too, and turns it off again at once. Call it from
   * a press. Gives `true` once the names are known.
   */
  request: () => Promise<boolean>;
}

type Answers = Omit<UseAudioDevicesReturn, "request" | "pending">;

const unknown: Answers = { devices: [], permission: "unknown", error: null };

/** The names a browser gives to what went wrong. */
const reasons: Record<string, AudioDevicesError> = {
  NotAllowedError: "denied",
  SecurityError: "denied",
  NotFoundError: "no-device",
  OverconstrainedError: "no-device",
  NotReadableError: "in-use",
  AbortError: "in-use",
};

const reasonOf = (error: unknown) => reasons[(error as DOMException)?.name] ?? "failed";

/**
 * Names seen so far, by id. Firefox and Safari hide them again once the microphone is off, and a device
 * that was pulled out has none.
 */
const names = new Map<string, string>();
/** Every list on the page: the permission that one of them got names the devices of all. */
const lists = new Set<() => Promise<void>>();

const turnOff = (stream: MediaStream | undefined) => {
  for (const track of stream?.getTracks() ?? []) track.stop();
};

/** "USB Audio (0d8c:0014)" is "USB Audio" to anybody but a driver. */
const plainName = (label: string) => label.replace(/\s*\([\da-f]{4}:[\da-f]{4}\)\s*$/i, "").trim();

/** Chrome lists the system's choices a second time under these. */
const isAlias = ({ deviceId }: MediaDeviceInfo) =>
  deviceId === "default" || deviceId === "communications";

async function askPermission(): Promise<PermissionStatus | undefined> {
  try {
    // Not every browser knows this name.
    return await navigator.permissions.query({ name: "microphone" as PermissionName });
  } catch {
    return undefined;
  }
}

/** The devices of one kind as people know them, the system's choice first. */
function toDevices(found: readonly MediaDeviceInfo[]): AudioDevice[] {
  const own: { id: string; label: string; group: string }[] = [];
  const count = new Map<string, number>();
  for (const device of found) {
    if (isAlias(device) || !device.deviceId) continue;
    const { deviceId: id, groupId: group } = device;
    const name = plainName(device.label) || names.get(id) || "";
    if (
      !name ||
      own.some((one) => one.id === id || (group && one.group === group && one.label === name))
    )
      continue;
    own.push({ id, label: name, group });
  }
  const alias = found.find(({ deviceId }) => deviceId === "default");
  const now =
    own.find(({ group }) => alias && group === alias.groupId)?.label ??
    // "Default - Built-in Microphone", in the browser's language.
    (alias ? plainName(alias.label).replace(/^.*? - /, "") : own[0]?.label);
  if (!now && own.length === 0) return [];
  return [
    { id: "", label: now ?? "", isDefault: true },
    ...own.map(({ id, label }) => {
      // Two of the same make are told apart by a number.
      const nth = (count.get(label) ?? 0) + 1;
      count.set(label, nth);
      const numbered = nth > 1 ? `${label} (${nth})` : label;
      names.set(id, numbered);
      return { id, label: numbered, isDefault: false };
    }),
  ];
}

async function readDevices(kind: AudioDeviceKind): Promise<Answers> {
  const media = navigator.mediaDevices;
  if (!media?.enumerateDevices)
    return { ...unknown, error: window.isSecureContext === false ? "insecure" : "unsupported" };
  if (kind === "output" && !("setSinkId" in HTMLMediaElement.prototype))
    return { ...unknown, error: "unsupported" };
  const status = await askPermission();
  if (status?.state === "denied") {
    names.clear();
    return { devices: [], permission: "denied", error: "denied" };
  }
  try {
    const sound = (await media.enumerateDevices()).filter((one) => one.kind.startsWith("audio"));
    if (sound.length === 0) return { ...unknown, error: "no-device" };
    // Until the microphone is allowed, a browser lists nameless ones.
    if (!sound.some(({ label, deviceId }) => label || names.has(deviceId)))
      return { ...unknown, permission: "prompt" };
    const devices = toDevices(sound.filter((one) => one.kind === `audio${kind}`));
    return { devices, permission: "granted", error: devices.length > 0 ? null : "no-device" };
  } catch (error) {
    return { ...unknown, error: reasonOf(error) };
  }
}

function useDevices(kind: AudioDeviceKind, active: boolean): UseAudioDevicesReturn {
  const [answers, setAnswers] = useState(unknown);
  const [pending, setPending] = useState(false);
  const here = useRef(false);

  useEffect(() => {
    if (!active) return;
    here.current = true;
    let last = 0;
    const refresh = async () => {
      last += 1;
      const own = last;
      const next = await readDevices(kind);
      // Of two looks at the same time the later one counts.
      if (here.current && own === last) setAnswers(next);
    };
    lists.add(refresh);
    refresh();
    const media = navigator.mediaDevices;
    media?.addEventListener?.("devicechange", refresh);
    let status: PermissionStatus | undefined;
    askPermission().then((found) => {
      if (!here.current || !lists.has(refresh)) return;
      status = found;
      status?.addEventListener?.("change", refresh);
    });
    return () => {
      here.current = false;
      last += 1;
      lists.delete(refresh);
      media?.removeEventListener?.("devicechange", refresh);
      status?.removeEventListener?.("change", refresh);
    };
  }, [kind, active]);

  const request = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) return false;
    setPending(true);
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // While it is on: some browsers tell the names only then.
      await Promise.all([...lists].map((refresh) => refresh()));
      return true;
    } catch (error) {
      const reason = reasonOf(error);
      // Somebody who closed the question without an answer can be asked again.
      const again = reason === "denied" && (await askPermission())?.state === "prompt";
      if (here.current)
        setAnswers({
          devices: [],
          permission: again ? "prompt" : reason === "denied" ? "denied" : "unknown",
          error: again ? null : reason,
        });
      return false;
    } finally {
      turnOff(stream);
      if (here.current) setPending(false);
    }
  }, []);

  return { ...answers, pending, request };
}

/**
 * The microphones or the speakers that are connected, by the names people know them by, and how to be
 * allowed to see them. The list follows what is plugged in and pulled out. It asks for nothing by itself.
 */
export function useAudioDevices(kind: AudioDeviceKind = "input"): UseAudioDevicesReturn {
  return useDevices(kind, true);
}

export interface MicrophonePickerLabels {
  /** The first option, from the name of the device it is now. Default `"System default (Built-in Microphone)"`. */
  systemDefault: (device: string) => string;
  /** The chosen device while it is away. Without a name if it isn't known. Default `"USB Mic, not connected"`. */
  notConnected: (device: string | undefined) => string;
  /** The button that asks for the microphone. Default `"Allow microphone"`. */
  allow: string;
  /** What it is for. Default `"Your browser shows your microphones once you allow it."` */
  allowHint: string;
  /** The same button after something went wrong. Default `"Try again"`. */
  tryAgain: string;
  /** What stands in the button's place when there is nothing to choose. Default `"No microphone"`. */
  none: string;
  /** What went wrong and what to do, for each reason. */
  problems: Readonly<Record<AudioDevicesError, string>>;
  /** The name of the level. Default `"Input level"`. */
  level: string;
  /** Beside the level at first. Default `"Say something"`. */
  speak: string;
  /** After three seconds, if there was a sound. Default `"We can hear you"`. */
  heard: string;
  /** After three seconds of silence. Default `"No sound yet"`. */
  silent: string;
}

const shared = {
  systemDefault: (device: string) => (device ? `System default (${device})` : "System default"),
  tryAgain: "Try again",
  level: "Input level",
  speak: "Say something",
  heard: "We can hear you",
  silent: "No sound yet",
};

const denied =
  "Your browser blocks the microphone on this page. Allow it in the settings beside the address, then try again.";
const inUse = "Another app is using the microphone. Close it there, then try again.";
const insecure =
  "This page has no secure connection (HTTPS), so your browser keeps it from your devices.";

const words: Record<AudioDeviceKind, MicrophonePickerLabels & { label: string }> = {
  input: {
    ...shared,
    label: "Microphone",
    notConnected: (device) => `${device ?? "Your microphone"}, not connected`,
    allow: "Allow microphone",
    allowHint: "Your browser shows your microphones once you allow it.",
    none: "No microphone",
    problems: {
      denied,
      insecure,
      "in-use": inUse,
      "no-device": "We can’t find a microphone. Connect one, and it shows up here.",
      unsupported: "This browser doesn’t let a page choose the microphone.",
      failed: "We couldn’t get to your microphone.",
    },
  },
  output: {
    ...shared,
    label: "Speaker",
    notConnected: (device) => `${device ?? "Your speaker"}, not connected`,
    allow: "Allow microphone",
    allowHint: "Your browser shows your speakers once you allow the microphone.",
    none: "System default",
    problems: {
      denied,
      insecure,
      "in-use": inUse,
      "no-device": "We can’t find a speaker. Connect one, and it shows up here.",
      unsupported: "This browser plays through the speaker that is set in your system.",
      failed: "We couldn’t get to your speakers.",
    },
  },
};

export interface MicrophonePickerOwnProps {
  /** Microphones, or speakers where the browser can choose one. Default `"input"`. */
  kind?: AudioDeviceKind | undefined;
  /** The id of the chosen device, when you keep it yourself. `""` is the system's choice. */
  value?: string | undefined;
  /** What it starts with, and goes back to when its form resets. Default `""`. */
  defaultValue?: string | undefined;
  /** Runs when somebody chooses, with the id and the device. */
  onValueChange?: ((deviceId: string, device: AudioDevice) => void) | undefined;
  /**
   * Runs with the id to use now whenever that is another one: `""` while the chosen device isn't
   * connected, and its own id again when it is back.
   */
  onActiveDeviceChange?: ((deviceId: string) => void) | undefined;
  /** The name of the chosen device from the last visit, to show while it isn't connected. */
  valueLabel?: string | undefined;
  /** Whether the open list shows how loud the chosen microphone is. Default `true`. */
  test?: boolean | undefined;
  /** A field with a border, or a quiet button for a row of them. Default `"outline"`. */
  variant?: "outline" | "ghost" | undefined;
  /** The height, as Button's: 32, 40 or 44px. Default `"md"`. */
  size?: FieldSize | undefined;
  /** Its name for screen readers, where no FieldLabel gives one. Default `"Microphone"` or `"Speaker"`. */
  label?: string | undefined;
  /** The other words. */
  labels?: Partial<MicrophonePickerLabels> | undefined;
  /** The name under which a form gets the id. */
  name?: string | undefined;
  /** Default `false`. */
  disabled?: boolean | undefined;
  /**
   * What `useAudioDevices(kind)` gave, if you call it yourself to say more beside the picker. Default:
   * it calls it.
   */
  audioDevices?: UseAudioDevicesReturn | undefined;
}

export type MicrophonePickerProps = MicrophonePickerOwnProps &
  Omit<ComponentPropsWithoutRef<"div">, keyof MicrophonePickerOwnProps | "children">;

/** How many parts the level has. */
const STEPS = 12;
/** As loud as a voice in front of a microphone, and louder than an empty room. */
const VOICE = 0.25;
/** How long somebody has to say something, in milliseconds. */
const PATIENCE = 3000;

/** Listens to one microphone while `active`, and turns it off again. */
function LevelTest({
  deviceId,
  active,
  labels,
}: {
  deviceId: string;
  active: boolean;
  labels: MicrophonePickerLabels;
}) {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [found, setFound] = useState<"speak" | "heard" | "silent" | AudioDevicesError>("speak");
  const level = useAudioLevel(stream, { active });
  const meter = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!active) return;
    let own: MediaStream | undefined;
    let over = false;
    navigator.mediaDevices
      .getUserMedia({ audio: deviceId ? { deviceId: { exact: deviceId } } : true })
      .then(
        (next) => {
          own = next;
          // The list was closed before the microphone was on.
          if (over) turnOff(next);
          else setStream(next);
        },
        (error) => {
          if (!over) setFound(reasonOf(error));
        },
      );
    return () => {
      over = true;
      turnOff(own);
      setStream(null);
      setFound("speak");
    };
  }, [active, deviceId]);

  useEffect(() => {
    if (!stream) return;
    let heard = false;
    let asked = false;
    let shown = -1;
    const timer = setTimeout(() => {
      asked = true;
      setFound(heard ? "heard" : "silent");
    }, PATIENCE);
    // Past React: it changes on every frame.
    const end = level.subscribe((loud) => {
      if (loud > VOICE && !heard) {
        heard = true;
        if (asked) setFound("heard");
      }
      const step = Math.round(loud * STEPS);
      if (step === shown || !meter.current) return;
      shown = step;
      meter.current.style.setProperty("--glowyx-microphone-picker-level", `${step / STEPS}`);
      meter.current.setAttribute("aria-valuenow", `${Math.round((step / STEPS) * 100)}`);
    });
    return () => {
      clearTimeout(timer);
      end();
    };
  }, [stream, level]);

  return (
    <div
      data-slot="microphone-picker-test"
      className="-mx-1 mt-1 -mb-1 flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-border border-t px-3 py-2.5"
    >
      {/* biome-ignore lint/a11y/useSemanticElements: a meter element can't be drawn in parts in every browser */}
      <span
        ref={meter}
        role="meter"
        aria-label={labels.level}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={0}
        data-slot="microphone-picker-level"
        className={cn(
          "relative block h-2.5 min-w-20 flex-1 overflow-hidden bg-[color-mix(in_oklab,--theme(--color-muted-foreground)_30%,--theme(--color-popover))] forced-colors:bg-[GrayText]",
          // Twelve parts with a gap between them, whatever the width.
          "[mask-image:linear-gradient(to_right,#000_70%,transparent_70%)] [mask-size:calc(100%/11.7)_100%]",
        )}
      >
        <span
          data-slot="microphone-picker-loudness"
          className="absolute inset-y-0 start-0 w-[calc(var(--glowyx-microphone-picker-level,0)*100%)] bg-success forced-colors:bg-[Highlight]"
        />
      </span>
      <span
        role="status"
        data-slot="microphone-picker-heard"
        className="min-w-28 text-muted-foreground text-xs"
      >
        {found === "speak" || found === "heard" || found === "silent"
          ? labels[found]
          : labels.problems[found]}
      </span>
    </div>
  );
}

const icons = {
  input: [MicIcon, MicOffIcon],
  output: [Volume2Icon, VolumeOffIcon],
} as const;

/**
 * Chooses a microphone or a speaker by its name, and shows whether the microphone hears you. It asks for
 * the microphone only when somebody presses its button. `className` and every other prop go to the
 * outermost element.
 */
export const MicrophonePicker = forwardRef<HTMLDivElement, MicrophonePickerProps>(
  function MicrophonePicker(
    {
      kind = "input",
      value: valueProp,
      defaultValue = "",
      onValueChange,
      onActiveDeviceChange,
      valueLabel,
      test = true,
      variant = "outline",
      size = "md",
      label = words[kind].label,
      labels: ownLabels,
      name,
      disabled = false,
      audioDevices,
      className,
      ...props
    },
    forwardedRef,
  ) {
    const own = useDevices(kind, audioDevices === undefined);
    const { devices, permission, error, pending, request } = audioDevices ?? own;
    const labels = { ...words[kind], ...ownLabels };
    const id = useId();
    const { key, ref } = useFormReset(forwardedRef);
    const [value, setValue] = useResetValue(key, valueProp, defaultValue);
    const [open, setOpen] = useState(false);
    const [asked, setAsked] = useState(false);
    const leadsOn = useRef(false);
    const chosenNow = useRef(false);
    const trigger = useRef<HTMLButtonElement>(null);
    const allow = useRef<HTMLButtonElement>(null);

    const missing = value !== "" && devices.length > 0 && !devices.some((one) => one.id === value);
    const active = missing ? "" : value;
    const used = useRef(value);
    const tell = useStableCallback(onActiveDeviceChange);
    useEffect(() => {
      // Without any device it isn't there either.
      if (devices.length === 0 || used.current === active) return;
      used.current = active;
      tell(active);
    }, [active, devices, tell]);

    const chosenName = valueLabel ?? names.get(value);
    const textOf = (device: AudioDevice) =>
      device.isDefault ? labels.systemDefault(device.label) : device.label;
    const options = [
      ...(devices.length > 0 ? devices : [{ id: "", label: "", isDefault: true }]).map(
        (device) => ({ ...device, text: textOf(device) }),
      ),
      // It stays in the list, or nothing in it would be chosen.
      ...(missing
        ? [
            {
              id: value,
              label: chosenName ?? "",
              isDefault: false,
              text: labels.notConnected(chosenName),
            },
          ]
        : []),
    ];
    // Before the browser has answered, the name from the last visit is all there is.
    const shown =
      options.find((one) => one.id === value)?.text ?? chosenName ?? labels.notConnected(undefined);

    const ready = error === null && permission !== "prompt";
    // The button goes when the names are known, and the focus would go with it.
    if (ready && asked) setAsked(false);
    useEffect(() => {
      if (!ready || !leadsOn.current) return;
      leadsOn.current = false;
      const active = trigger.current?.ownerDocument.activeElement;
      if (!active || active === active.ownerDocument.body) trigger.current?.focus();
    }, [ready]);

    const [Icon, OffIcon] = icons[kind];
    const hopeless = error === "no-device" || error === "insecure" || error === "unsupported";
    const quiet = variant === "ghost";
    const themeScope = useThemeScope();

    return (
      <div
        ref={ref}
        data-slot="microphone-picker"
        data-kind={kind}
        data-variant={variant}
        data-size={size}
        className={cn(
          "relative flex min-w-0 flex-col gap-1.5",
          quiet ? "w-fit max-w-full" : "w-full",
          className,
        )}
        {...props}
      >
        {ready ? (
          <Select
            items={options.map((one) => ({ value: one.id, label: one.text }))}
            value={value}
            onValueChange={(next) => {
              const device = devices.find((one) => one.id === next);
              if (!device || next === value) return;
              chosenNow.current = true;
              setValue(device.id);
              onValueChange?.(device.id, device);
            }}
            open={open}
            onOpenChange={(next, details) => {
              // Another microphone is chosen to see whether that one works: the level goes on.
              if (!next && chosenNow.current && test && kind === "input") details.cancel();
              else setOpen(next);
              chosenNow.current = false;
            }}
            name={name}
            disabled={disabled}
          >
            <SelectTrigger
              ref={trigger}
              size={size}
              variant={quiet ? "plain" : undefined}
              aria-label={label}
              data-slot="microphone-picker-trigger"
              className={
                quiet
                  ? "rounded-(--glowyx-radius-control,calc(var(--radius)*4)) font-medium not-data-disabled:hover:[--field-bg:var(--muted)]"
                  : undefined
              }
            >
              <Icon
                aria-hidden="true"
                data-slot="microphone-picker-icon"
                className={cn("size-4", !quiet && "text-muted-foreground")}
              />
              {/* The system's choice is a value like any other, though its id is empty. */}
              <SelectValue className="data-placeholder:text-inherit forced-colors:data-placeholder:text-inherit">
                {shown}
              </SelectValue>
            </SelectTrigger>
            <BaseSelect.Portal className={themeScope}>
              <BaseSelect.Positioner
                data-slot="microphone-picker-positioner"
                className={popupClasses.positioner}
                sideOffset={4}
                align="start"
                alignItemWithTrigger={false}
              >
                <BaseSelect.Popup
                  data-slot="microphone-picker-content"
                  className={cn(
                    popupClasses.surface,
                    "flex max-h-(--available-height) w-max min-w-[max(var(--anchor-width),14rem)] flex-col",
                  )}
                >
                  <BaseSelect.List
                    data-slot="microphone-picker-list"
                    className="relative min-h-0 flex-1 overflow-y-auto"
                  >
                    {options.map((one) => (
                      <SelectItem key={one.id} value={one.id}>
                        {one.text}
                      </SelectItem>
                    ))}
                  </BaseSelect.List>
                  {/* Below the list: nothing but options may stand in one. */}
                  {test && kind === "input" && devices.length > 0 && (
                    <LevelTest key={active} deviceId={active} active={open} labels={labels} />
                  )}
                </BaseSelect.Popup>
              </BaseSelect.Positioner>
            </BaseSelect.Portal>
          </Select>
        ) : (
          // The form gets what was chosen on the last visit also while nobody can choose.
          <FormValue value={value} name={name} disabled={disabled} focusRef={allow}>
            {(field) => (
              <>
                <Button
                  ref={allow}
                  variant={variant}
                  size={size}
                  data-slot="microphone-picker-allow"
                  loading={pending}
                  disabled={field.disabled || hopeless}
                  focusableWhenDisabled={hopeless && !field.disabled}
                  aria-describedby={[`${id}-hint`, field["aria-describedby"]]
                    .filter(Boolean)
                    .join(" ")}
                  onFocus={field.onFocus}
                  onBlur={field.onBlur}
                  className={cn(
                    "max-w-full justify-start",
                    !quiet && "rounded-md px-3 font-normal",
                  )}
                  onClick={() => {
                    setAsked(true);
                    leadsOn.current = true;
                    request();
                  }}
                >
                  {error ? <OffIcon aria-hidden="true" /> : <Icon aria-hidden="true" />}
                  <span data-slot="microphone-picker-text" className="truncate">
                    {hopeless ? labels.none : error ? labels.tryAgain : labels.allow}
                  </span>
                </Button>
                <p
                  key={error}
                  id={`${id}-hint`}
                  data-slot="microphone-picker-hint"
                  // What a press brought is said at once. What was so from the start is found by reading.
                  role={asked && error ? "alert" : undefined}
                  className={cn(
                    "text-muted-foreground text-xs/relaxed wrap-break-word",
                    quiet && "max-w-64",
                  )}
                >
                  {error ? labels.problems[error] : labels.allowHint}
                </p>
              </>
            )}
          </FormValue>
        )}
      </div>
    );
  },
);
