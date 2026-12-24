"use client";

import {
  CallControls,
  CallGrid,
  type CallPerson,
  CallTile,
  IconButton,
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
} from "glowyx-ui";
import { EllipsisIcon, SettingsIcon } from "lucide-react";
import { useState } from "react";

/** A drawn person, so that nothing has to be asked for. Yours is a MediaStream: stream={member.stream}. */
const camera = (wall: string, shirt: string, hair: string, skin: string) => (
  <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path fill={wall} d="M0 0h320v180H0z" />
    <path
      fill="#fff"
      opacity=".14"
      d="M22 18h70v60H22zM236 92h84v6h-84zM250 62h10v30h-10zM264 70h8v22h-8z"
    />
    <path fill={shirt} d="M88 180c2-40 28-56 72-56s70 16 72 56z" />
    <path fill={skin} d="M146 104h28v24a14 12 0 0 1-28 0z" />
    <ellipse cx="160" cy="80" rx="29" ry="35" fill={skin} />
    <path
      fill={hair}
      d="M129 84c-6-30 8-50 32-50s37 20 30 50c-4-18-14-26-32-28-16 2-26 10-30 28z"
    />
  </svg>
);

const others: CallPerson[] = [
  {
    id: "tomas",
    name: "Tomás Rivera",
    speaking: true,
    stream: camera("#5b4b6e", "#4f9d8b", "#17120f", "#b97a56"),
  },
  {
    id: "yuki",
    name: "Yuki Tanabe",
    stream: camera("#4a6350", "#d46a6a", "#1c1a1f", "#edc3a2"),
  },
];

export default function CallGridControls() {
  const [microphone, setMicrophone] = useState(true);
  const [cameraOn, setCamera] = useState(true);
  const [input, setInput] = useState("built-in");
  const [present, setPresent] = useState(others);
  const self: CallPerson = {
    id: "mira",
    name: "Mira Halvorsen",
    self: true,
    muted: !microphone,
    cameraOff: !cameraOn,
    stream: camera("#3d5a6c", "#e0a458", "#2b1d16", "#d9a07b"),
  };

  return (
    <div className="flex w-full max-w-3xl flex-col items-center gap-4">
      <CallGrid
        people={[self, ...present]}
        renderTile={(person, tile) => (
          <CallTile {...tile}>
            {!person.self && (
              <Menu>
                <MenuTrigger
                  render={
                    <IconButton size="sm" label={`Options for ${person.name}`}>
                      <EllipsisIcon />
                    </IconButton>
                  }
                />
                <MenuContent align="end">
                  <MenuItem
                    onClick={() => setPresent(present.filter(({ id }) => id !== person.id))}
                  >
                    Remove from the call
                  </MenuItem>
                </MenuContent>
              </Menu>
            )}
          </CallTile>
        )}
      />
      <CallControls
        microphone={microphone}
        onMicrophoneChange={setMicrophone}
        camera={cameraOn}
        onCameraChange={setCamera}
        onHangUp={() => setPresent([])}
        more={
          <Menu>
            <MenuTrigger
              render={
                <IconButton variant="secondary" label="Microphones and settings">
                  <SettingsIcon />
                </IconButton>
              }
            />
            <MenuContent side="top">
              <MenuGroup>
                <MenuGroupLabel>Microphone</MenuGroupLabel>
                <MenuRadioGroup value={input} onValueChange={setInput}>
                  <MenuRadioItem value="built-in">Built-in microphone</MenuRadioItem>
                  <MenuRadioItem value="headset">Headset</MenuRadioItem>
                </MenuRadioGroup>
              </MenuGroup>
              <MenuSeparator />
              <MenuItem onClick={() => setPresent(others)}>Call them all again</MenuItem>
            </MenuContent>
          </Menu>
        }
      />
    </div>
  );
}
