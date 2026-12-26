import type { CameraCaptureOwnProps, UseCameraOptions, UseCameraReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const capture: PropDocs<CameraCaptureOwnProps> = {
  value: {
    type: "File | null",
    description:
      "The photo. Use with onValueChange to control it. Leave it at null and the camera goes on after each photo, for the next one.",
  },
  defaultValue: { type: "File | null", default: "null", description: "The photo at first." },
  onValueChange: {
    type: "(photo: File | null) => void",
    description:
      "Called with a photo once somebody has chosen to use it, and with null when it is taken away.",
  },
  facing: {
    type: '"user" | "environment"',
    description:
      "Which way the camera looks: at the person, or away from them. Use with onFacingChange to control it.",
  },
  defaultFacing: {
    type: '"user" | "environment"',
    default: '"user"',
    description: "The first camera, when you do not control it.",
  },
  onFacingChange: {
    type: '(facing: "user" | "environment") => void',
    description: "Called when somebody switches from one side of a phone to the other.",
  },
  guide: {
    type: '"none" | "face" | "document" | "square"',
    default: '"none"',
    description:
      "A window over the picture to fit something in. The photo is cut to it, with a small margin. The one for a document has the shape of a page, and lies as the picture does: upright on a phone held upright.",
  },
  mirror: {
    type: "boolean",
    default: "for a camera that looks at the person",
    description:
      "Shows the preview as a mirror does. The photo never is one, or writing would read backwards.",
  },
  output: {
    type: "{ type?: string; quality?: number; maxSide?: number }",
    default: '{ type: "image/jpeg", quality: 0.9, maxSide: 1920 }',
    description:
      "How the file is written. maxSide is the most pixels its longer side has. A chosen file is written the same way.",
  },
  countdown: {
    type: "0 | 3 | 10",
    default: "0",
    description: "Seconds from the press to the photo.",
  },
  camera: {
    type: "UseCameraReturn",
    description:
      "A camera from your own useCamera, to read its picture or to steer it from outside. Give that one the facing, and change it in onFacingChange: without that nobody is offered another camera.",
  },
  fallback: {
    type: "ReactNode",
    default: "a button that takes a file",
    description:
      "What stands beside the button that starts the camera, for people without one. null for nothing.",
  },
  name: { type: "string", description: "Sends the photo as a file under this name." },
  required: {
    type: "boolean",
    default: "false",
    description: "The form isn't sent without a photo.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Nothing can be pressed, and the camera goes off.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  labels: {
    type: "Partial<CameraCaptureLabels>",
    description:
      "Every word of it, for another language: camera, preview, intro, start, asking, shutter, countdown, cancel, taken, photo, use, retake, remove, switchCamera, torch, file, retry, faceGuide, documentGuide, squareGuide, denied, noDevice, inUse, unsupported, lost, failed and unreadable. countdown is a function of the seconds.",
  },
};

const options: PropDocs<UseCameraOptions> = {
  facing: {
    type: '"user" | "environment"',
    default: '"user"',
    description: "Which way the camera looks. A change switches a camera that is live.",
  },
  deviceId: {
    type: "string",
    description: "One certain camera, by its id from devices. It comes before facing.",
  },
};

const camera: PropDocs<UseCameraReturn> = {
  status: {
    type: '"idle" | "asking" | "live" | "error"',
    description: "What it does now. While it is asking, the browser's own question may be open.",
  },
  error: {
    type: '"denied" | "no-device" | "in-use" | "unsupported" | "lost" | "failed" | null',
    description: "Why the status is error.",
  },
  stream: {
    type: "MediaStream | null",
    description: "The camera's picture while it is live.",
  },
  devices: {
    type: "readonly MediaDeviceInfo[]",
    description: "All cameras, once one was live. Before that the browser doesn't name them.",
  },
  torch: {
    type: "boolean | null",
    description: "Whether the camera's light is on. null for a camera without one.",
  },
  start: {
    type: "() => void",
    description: "Asks for the camera. Does nothing while it asks or is live.",
  },
  stop: { type: "() => void", description: "Turns the camera off. Also clears an error." },
  takePhoto: {
    type: "(options?: { crop?, type?, quality?, maxSide? }) => Promise<File>",
    description:
      "A photo of what the camera sees now, never mirrored. crop is a part of the camera's own picture, { x, y, width, height } in its pixels, or a function of its width and height. Rejects when the camera isn't live.",
  },
  setTorch: {
    type: "(on: boolean) => void",
    description: "Turns the light on or off, if the camera has one.",
  },
  videoRef: {
    type: "RefCallback<HTMLVideoElement>",
    description: "Goes on the video that shows the camera, and gives it all it needs to play.",
  },
};

export default {
  kind: "component",
  id: "camera-capture",
  title: "Camera Capture",
  description: "Takes a photo with the device's camera, with a guide and a second try.",
  category: "media",
  keywords: [
    "camera",
    "webcam",
    "take photo",
    "selfie",
    "scan document",
    "getUserMedia",
    "identity check",
  ],
  imports: ["CameraCapture"],
  usage: `export function ProfilePhoto({ onPhoto }: { onPhoto: (photo: File | null) => void }) {
  return <CameraCapture guide="face" onValueChange={onPhoto} />;
}`,
  clientUsage: true,
  examples: [
    "camera-capture-profile",
    "camera-capture-document",
    "camera-capture-several",
    "camera-capture-in-a-form",
    "camera-capture-own-look",
  ],
  exampleTitles: {
    "camera-capture-profile": "A picture of yourself",
    "camera-capture-document": "A page of paper",
    "camera-capture-several": "Several photos",
    "camera-capture-in-a-form": "In a form",
    "camera-capture-own-look": "A look of your own",
  },
  props: [
    { component: "CameraCapture", rows: capture, inherits: renderNote("div") },
    { component: "useCamera(options)", rows: options },
    { component: "useCamera returns", rows: camera },
  ],
  variants: {
    axes: {
      guide: ["none", "face", "document", "square"],
      state: ["idle", "asking", "live", "photo", "denied", "unavailable"],
    },
    except: [
      {
        when: {
          guide: ["face", "document", "square"],
          state: ["idle", "asking", "photo", "denied", "unavailable"],
        },
        why: "A guide shows over a live picture only.",
      },
    ],
  },
  notes: [
    {
      id: "when-it-is-on",
      title: "When the camera is on",
      text: "Nobody is asked for the camera before they press the button: people say no to a question they don't expect, and most browsers don't ask twice. It is off once a photo is used, when the component goes, when a dialog around it is hidden, and after 30 seconds in a tab that nobody sees.",
    },
    {
      id: "no-camera",
      title: "Without a camera",
      text: 'The browser gives a page the camera only over HTTPS and on localhost. In a frame, the page around it has to allow it with `allow="camera"`. When there is none, when it is in use or when somebody says no, a sentence says what to do, and a file does as well: on a phone that button then opens the camera app.',
    },
    {
      id: "the-file",
      title: "The file",
      text: "The photo is what the camera sees, not the mirror of the preview. With a `guide` it is cut to the window and a margin of six percent on each side. A chosen file is written anew as well, so it isn't larger than a photo, and what a phone notes in it, such as the place, is gone.",
    },
    {
      id: "in-a-form",
      title: "Sending it with a form",
      text: 'With a `name`, or in a Field with one, `new FormData(form)` holds the photo as a file. A form that the browser sends by itself needs `encType="multipart/form-data"`, as for every file. In `onFormSubmit` of Form the value is only the file\'s name: read the FormData there.',
    },
    {
      id: "reading-frames",
      title: "Reading the picture",
      text: "Nothing here recognises codes or faces. To do that, call `useCamera` yourself, read its `stream` or your own video, and pass the hook's result as `camera` if you want this look with it.",
      code: `const camera = useCamera({ facing: "environment" });

useEffect(() => {
  if (camera.stream) return scan(camera.stream, onCode);
}, [camera.stream]);

return <CameraCapture camera={camera} facing="environment" guide="square" />;`,
    },
  ],
  accessibility:
    "Every step is a button with words or a name, and the focus goes along: from “Start camera” to “Take photo”, from there to “Use photo”. That a photo was taken is announced, and so are a countdown and what went wrong. What a guide asks for stands there as text. Somebody who can't see the preview can choose a file, or have a photo taken by somebody else: don't make the camera the only way.",
  motion:
    "A short flash fades when a photo is taken, over 300 ms. With reduced motion there is none.",
  size: {
    limit: 7000,
    why: "The camera with its six ways to fail, the preview, the guides, the countdown, the review and all their words are one job here. Apps that don't import it don't carry it.",
  },
  variables: [
    {
      name: "--glowyx-camera-capture-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.25)",
      description: "The corner.",
    },
    {
      name: "--glowyx-camera-capture-max-height",
      default: "70svh",
      description: "The most height of the picture.",
      part: "camera-capture-stage",
    },
  ],
} as const satisfies Item;
