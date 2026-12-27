import type {
  CallControlsLabels,
  CallControlsOwnProps,
  CallGridLabels,
  CallGridOwnProps,
  CallPerson,
  CallTileOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const labels = {
  type: "Partial<CallGridLabels>",
  description: "Your words in place of the English ones. They are listed below.",
};

const gridProps: PropDocs<CallGridOwnProps> = {
  people: {
    type: "readonly CallPerson[]",
    description:
      "Everybody in the call, you among them. Everyone keeps their tile, however you sort the list, and new ones come last.",
  },
  layout: {
    type: '"grid" | "speaker" | "strip"',
    default: '"grid"',
    description:
      "All alike, the one who speaks large with the others below, or one row for beside a document. A shared or pinned tile is large in the first two.",
  },
  pinned: {
    type: "string | null",
    description:
      'The id of the person who is pinned, or null. A shared screen has ":screen" after the person\'s id.',
  },
  defaultPinned: {
    type: "string | null",
    default: "null",
    description: "Who is pinned at the beginning.",
  },
  onPinnedChange: {
    type: "(pinned: string | null) => void",
    description: "Called when somebody is pinned or let go.",
  },
  showPinButton: {
    type: "boolean",
    default: "true",
    description: "Whether each tile has a button to pin it. A strip has none.",
  },
  max: {
    type: "number",
    default: "9",
    description:
      "At most so many tiles. When there are more people, the last tile is a count of those who aren't shown. They are still heard.",
  },
  onMoreClick: {
    type: "() => void",
    description: "Makes the tile with the count a button, for a list of everybody.",
  },
  renderTile: {
    type: "(person: CallPerson, tile: CallTileOwnProps) => ReactNode",
    description: "Draws a tile. Hand the second argument on to a CallTile, with a menu in it.",
  },
  silent: {
    type: "boolean",
    default: "false",
    description: "Plays no sound. For a calling library that does it by itself.",
  },
  outputDevice: {
    type: "string",
    description:
      "The deviceId of the loudspeaker, from enumerateDevices. Browsers that can't choose one keep their own.",
  },
  label: {
    type: "string",
    default: '"People in the call"',
    description: "What screen readers call the list.",
  },
  labels,
};

const personRows: PropDocs<CallPerson> = {
  id: { type: "string", description: "Stays the same as long as they are in the call." },
  name: { type: "string", description: "Shown on the tile." },
  avatar: {
    type: "string",
    description:
      "The address of their picture, for when there is no camera. Default their initials.",
  },
  stream: {
    type: "MediaStream | ReactElement | null",
    description:
      "Their camera and microphone. A MediaStream, or the element that your calling library draws it with; the sound is then the library's.",
  },
  muted: {
    type: "boolean",
    description: "Whether their microphone is off. It is only shown: turn the track off yourself.",
  },
  cameraOff: { type: "boolean", description: "Whether their camera is off." },
  speaking: {
    type: "boolean",
    description: "Whether they speak at this moment. Somebody who is muted doesn't.",
  },
  screen: { type: "MediaStream | ReactElement | null", description: "The screen they share." },
  connection: {
    type: '"good" | "poor" | "lost"',
    default: '"good"',
    description: "Poor and lost are written on the tile, and lost dims it.",
  },
  self: {
    type: "boolean",
    description: "Whether it is you: your picture is mirrored and your sound never played.",
  },
  mirrored: {
    type: "boolean",
    default: "self",
    description: "Whether the picture is mirrored. Turn it off for the camera on a phone's back.",
  },
};

const tileProps: PropDocs<CallTileOwnProps> = {
  person: { type: "CallPerson", description: "Who it is, and how they are." },
  screen: {
    type: "boolean",
    default: "false",
    description: "Draws the screen they share in place of their camera.",
  },
  pinned: { type: "boolean", default: "false", description: "Whether the tile is pinned." },
  onPinnedChange: {
    type: "(pinned: boolean) => void",
    description: "Called by the button that pins. Without it there is no button.",
  },
  silent: {
    type: "boolean",
    default: "false",
    description:
      "Plays no sound. Without it a tile plays the sound of what it draws. CallGrid passes true, since it plays everybody's itself.",
  },
  labels,
  children: {
    type: "ReactNode",
    description:
      "Buttons for the corner, such as a menu. They show with the pointer on the tile or the focus in it, and always on a touch screen.",
  },
};

const change = "(on: boolean) => void | Promise";

const controlsProps: PropDocs<CallControlsOwnProps> = {
  microphone: { type: "boolean", description: "Whether the microphone is on." },
  defaultMicrophone: {
    type: "boolean",
    default: "true",
    description: "Whether it is on at the beginning.",
  },
  onMicrophoneChange: {
    type: change,
    description:
      "Called with what is wanted. Without it there is no button. While a promise is on its way the button waits, and when it is broken nothing changes.",
  },
  camera: { type: "boolean", description: "Whether the camera is on." },
  defaultCamera: {
    type: "boolean",
    default: "true",
    description: "Whether it is on at the beginning.",
  },
  onCameraChange: { type: change, description: "As onMicrophoneChange." },
  screen: { type: "boolean", description: "Whether you share your screen." },
  defaultScreen: {
    type: "boolean",
    default: "false",
    description: "Whether you do at the beginning.",
  },
  onScreenChange: {
    type: change,
    description: "As onMicrophoneChange. Leave it out on phones, which can't share a screen.",
  },
  onHangUp: {
    type: "() => void | Promise",
    description: "Ends the call. Without it there is no button.",
  },
  more: { type: "ReactNode", description: "Buttons of your own, before the one that hangs up." },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Takes the microphone, the camera and the screen out of use while the call begins. Hanging up always works.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "32, 40 or 44px." },
  labels: {
    type: "Partial<CallControlsLabels>",
    description: "Your words in place of the English ones. They are listed below.",
  },
};

const names = "(names: readonly string[]) => string";

const gridWords: PropDocs<CallGridLabels> = {
  self: { type: "(name: string) => string", default: '"Ada (you)"', description: "Your own name." },
  screen: {
    type: "(name: string, self: boolean) => string",
    default: '"Ada’s screen"',
    description: 'The name of a shared screen. Your own is "Your screen".',
  },
  tile: {
    type: "(person: CallPerson) => string",
    default: '"Ada, muted, camera off"',
    description: "What screen readers hear of a tile, with all that the signs on it say.",
  },
  poor: { type: "string", default: '"Poor connection"', description: "On the tile." },
  lost: { type: "string", default: '"Connection lost"', description: "On the tile." },
  hear: {
    type: "string",
    default: '"Press to hear"',
    description: "The button that shows when the browser refuses to play sound.",
  },
  pin: { type: "(name: string) => string", default: '"Pin Ada"', description: "The button." },
  unpin: {
    type: "(name: string) => string",
    default: '"Unpin Ada"',
    description: "The same button on a pinned tile.",
  },
  more: {
    type: "(count: number) => string",
    default: '"3 more people"',
    description: "The tile with the count.",
  },
  joined: { type: names, default: '"Ada and Ben joined."', description: "Said aloud." },
  left: { type: names, default: '"Ada left."', description: "Said aloud." },
  sharing: { type: names, default: '"Ada shares a screen."', description: "Said aloud." },
  stoppedSharing: { type: names, default: '"Ada stopped sharing."', description: "Said aloud." },
  empty: {
    type: "string",
    default: '"Nobody is here yet"',
    description: "Shown while the list is empty.",
  },
};

const controlsWords: PropDocs<CallControlsLabels> = {
  group: { type: "string", default: '"Call controls"', description: "Names the group." },
  microphoneOn: {
    type: "string",
    default: '"Turn microphone on"',
    description: "While it is off.",
  },
  microphoneOff: {
    type: "string",
    default: '"Turn microphone off"',
    description: "While it is on.",
  },
  cameraOn: { type: "string", default: '"Turn camera on"', description: "While it is off." },
  cameraOff: { type: "string", default: '"Turn camera off"', description: "While it is on." },
  screenOn: { type: "string", default: '"Share your screen"', description: "While it is off." },
  screenOff: {
    type: "string",
    default: '"Stop sharing your screen"',
    description: "While it is on.",
  },
  hangUp: { type: "string", default: '"Hang up"', description: "The last button." },
};

export default {
  kind: "component",
  id: "call-grid",
  title: "Call Grid",
  description:
    "Tiles for the people in a video call: who speaks, who is muted, whose camera is off.",
  category: "media",
  keywords: [
    "video call",
    "video conference",
    "meeting",
    "webrtc",
    "video tiles",
    "active speaker",
    "screen sharing",
    "mute button",
  ],
  imports: ["CallGrid"],
  usage:
    'export function Room() {\n  return (\n    <CallGrid\n      people={[\n        { id: "ada", name: "Ada Lovelace", self: true, muted: true },\n        { id: "ben", name: "Ben Okafor", speaking: true },\n      ]}\n    />\n  );\n}',
  examples: [
    "call-grid-six-people",
    "call-grid-speaker",
    "call-grid-screen",
    "call-grid-controls",
    "call-grid-own-camera",
    "call-grid-strip",
  ],
  exampleTitles: {
    "call-grid-speaker": "The speaker large",
    "call-grid-screen": "A shared screen",
    "call-grid-controls": "Controls, and a menu on each tile",
    "call-grid-own-camera": "Your own camera",
    "call-grid-strip": "A strip beside a document",
  },
  notes: [
    {
      id: "streams",
      title: "Where the streams come from",
      text: "The grid draws a call and opens no connection. Give each person the `MediaStream` that your calling library or your own `RTCPeerConnection` hands out. If the library has an element that draws a camera, pass that as `stream` instead, and set `silent` when the library plays the sound too. Stopping the tracks when the call ends stays with you.",
      code: "<CallGrid\n  people={members.map((member) => ({\n    id: member.id,\n    name: member.name,\n    stream: member.stream,\n    muted: !member.microphoneOn,\n    cameraOff: !member.cameraOn,\n    self: member.id === me.id,\n  }))}\n/>",
    },
    {
      id: "size",
      title: "The room it takes",
      text: "It fills a parent that has a height, and is 16:9 in one that has none, but at least 20rem high. The number of columns follows the shape of that box, so the same grid is right on a phone held upright and on a wide screen. A strip is as high as its tiles, which are 10rem wide: set `--glowyx-call-grid-strip` for another width.",
      code: '<div className="flex h-dvh flex-col items-center gap-4 p-4">\n  <CallGrid people={people} className="min-h-0 flex-1" />\n  <CallControls onHangUp={leave} />\n</div>',
    },
    {
      id: "places",
      title: "Who is shown, and who is large",
      text: "Speaking changes the ring on a tile and never the order. With more than `max` people, somebody hidden who begins to speak takes the tile of the one who has been silent longest. The large tile belongs to whatever came last, a pin or a shared screen. Your own screen stays small, or it would show itself in itself.",
    },
    {
      id: "speaking",
      title: "Who speaks",
      text: "Most calling libraries tell you. Otherwise measure a stream with `useAudioLevel`. Keep `speaking` true for about a second after the last sound, or the ring flickers between two words.",
    },
    {
      id: "sound",
      title: "When there is no sound",
      text: "Browsers play sound only after a press on the page. When one refuses, a button says Press to hear, and one press starts everybody. If people press Join on the same page, they never see it.",
    },
  ],
  props: [
    { component: "CallGrid", rows: gridProps, inherits: renderNote("div") },
    { component: "CallPerson", rows: personRows },
    { component: "CallTile", rows: tileProps, inherits: renderNote("div") },
    { component: "CallControls", rows: controlsProps, inherits: renderNote("div") },
    { component: "CallGridLabels", rows: gridWords },
    { component: "CallControlsLabels", rows: controlsWords },
  ],
  variants: {
    axes: {
      layout: ["grid", "speaker", "strip"],
      state: ["default", "speaking", "muted", "camera-off", "screen", "poor", "lost"],
    },
    except: [
      {
        when: {
          layout: ["speaker", "strip"],
          state: ["speaking", "muted", "camera-off", "screen", "poor", "lost"],
        },
        why: "A tile looks the same in every layout.",
      },
    ],
  },
  accessibility:
    'The people are a list, and each tile is a group whose name says it all: "Ada Lovelace, muted, speaking". Who joins, who leaves and who shares a screen is said politely, gathered over two seconds. Who speaks isn\'t, as it would talk over the call. Each sign on a tile has a shape of its own, so none rests on colour. The buttons say what a press does and stay in their place. A strip that is wider than its room can be reached by Tab and scrolled with the arrow keys.',
  motion:
    "Tiles glide to their new places within 200 ms, and the ring around a speaker fades in. With reduced motion both happen at once.",
  size: {
    limit: 6500,
    why: "Tiles, streams, sound, the news of who comes and goes, and the controls are one call.",
  },
  variables: [
    {
      name: "--glowyx-call-grid-radius",
      type: "radius",
      default: "var(--glowyx-radius-media, calc(var(--radius) * 1.25))",
      description: "The corner of a picture.",
      part: "call-tile",
    },
  ],
} as const satisfies Item;
