"use client";

import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldDescription,
  FieldLabel,
  ImageCropper,
  ImageCropperArea,
  ImageCropperZoom,
  Input,
  useImageCropper,
  useObjectUrl,
} from "glowyx-ui";
import { useState } from "react";

function Save({ onSave }: { onSave: (file: File) => void }) {
  const { getFile, status } = useImageCropper();
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    try {
      onSave(await getFile({ width: 800, type: "image/jpeg" }));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Button loading={saving} disabled={status !== "loaded"} onClick={save}>
      Save
    </Button>
  );
}

export default function ImageCropperInADialog() {
  const [chosen, setChosen] = useState<File | null>(null);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<File | null>(null);
  const url = useObjectUrl(saved);

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <Field>
        <FieldLabel>Picture of the dish</FieldLabel>
        <Input
          type="file"
          accept="image/*"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            // So that the same file can be chosen again.
            event.currentTarget.value = "";
            if (!file) return;
            setChosen(file);
            setOpen(true);
          }}
        />
        <FieldDescription>You choose the part to show in the next step.</FieldDescription>
      </Field>
      {url ? (
        // biome-ignore lint/performance/noImgElement: the file is on this device already.
        <img src={url} alt="The dish, as guests will see it" className="w-full rounded-xl" />
      ) : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          {chosen ? (
            <ImageCropper src={chosen} defaultRatio={4 / 3}>
              <DialogHeader>
                <DialogTitle>Choose the part to show</DialogTitle>
                <DialogDescription>Move the picture under the frame.</DialogDescription>
              </DialogHeader>
              <ImageCropperArea />
              <ImageCropperZoom />
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
                <Save
                  onSave={(file) => {
                    setSaved(file);
                    setOpen(false);
                  }}
                />
              </DialogFooter>
            </ImageCropper>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
