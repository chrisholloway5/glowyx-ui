"use client";

import {
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  PromptInput,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  usePromptInput,
} from "glowyx-ui";
import { Camera, Monitor, Paperclip, Plus } from "lucide-react";
import { useState } from "react";

/** One picture of a screen or window that the visitor picks. */
async function pictureOfScreen(): Promise<File | null> {
  const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
  const video = Object.assign(document.createElement("video"), { srcObject: stream, muted: true });
  await video.play();
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d")?.drawImage(video, 0, 0);
  for (const track of stream.getTracks()) track.stop();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
  return blob && new File([blob], "Screen.png", { type: blob.type });
}

function PlusMenu({ onScreen }: { onScreen: (file: File) => void }) {
  const { openFiles } = usePromptInput();
  const addScreen = async () => {
    // It rejects when the visitor changes their mind.
    const file = await pictureOfScreen().catch(() => null);
    if (file) onScreen(file);
  };
  return (
    <Menu>
      <MenuTrigger render={<IconButton size="sm" label="Add" />}>
        <Plus />
      </MenuTrigger>
      <MenuContent align="start">
        <MenuItem onClick={() => openFiles()}>
          <Paperclip />
          Files
        </MenuItem>
        <MenuItem onClick={() => openFiles({ accept: "image/*", capture: "environment" })}>
          <Camera />
          Camera
        </MenuItem>
        <MenuItem onClick={addScreen}>
          <Monitor />
          Picture of the screen
        </MenuItem>
      </MenuContent>
    </Menu>
  );
}

export default function PromptInputPlusMenu() {
  const [files, setFiles] = useState<File[]>([]);
  const add = (added: File[]) => setFiles((all) => [...all, ...added]);
  return (
    <PromptInput
      className="max-w-xl"
      onFiles={add}
      allowEmpty={files.length > 0}
      onSubmit={() => setFiles([])}
    >
      {files.length > 0 && (
        <PromptInputHeader className="wrap-anywhere px-4 text-muted-foreground text-sm">
          {files.map(({ name }) => name).join(", ")}
        </PromptInputHeader>
      )}
      <PromptInputTextarea placeholder="Describe the problem, or show it" />
      <PromptInputToolbar>
        <PlusMenu onScreen={(file) => add([file])} />
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  );
}
