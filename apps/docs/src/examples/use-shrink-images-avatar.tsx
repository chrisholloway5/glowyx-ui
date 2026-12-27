"use client";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  formatBytes,
  useFilePicker,
  useObjectUrl,
  useShrinkImages,
} from "glowyx-ui";
import { useState } from "react";

export default function UseShrinkImagesAvatar() {
  const { open } = useFilePicker({ accept: "image/*" });
  const { shrink, pending } = useShrinkImages({ maxSide: 256, type: "image/webp" });
  const [picture, setPicture] = useState<File | null>(null);
  const [message, setMessage] = useState("");
  const url = useObjectUrl(picture);

  const choose = async () => {
    const [image] = await shrink(await open());
    if (!image) return;
    const isPicture = image.file.type.startsWith("image/") && !image.error;
    if (isPicture) setPicture(image.file);
    setMessage(
      isPicture
        ? `Your picture is ready: ${formatBytes(image.file.size, { locale: "en" })}.`
        : "This picture can't be opened here. Choose a JPEG or a PNG.",
    );
  };

  return (
    <div className="flex items-center gap-4">
      <Avatar size="lg">
        {url && <AvatarImage src={url} alt="Your picture" />}
        <AvatarFallback>JD</AvatarFallback>
      </Avatar>
      <div className="flex flex-col items-start gap-2">
        <Button variant="outline" disabled={pending} focusableWhenDisabled onClick={choose}>
          Change picture
        </Button>
        <p role="status" className="text-muted-foreground text-sm">
          {message}
        </p>
      </div>
    </div>
  );
}
