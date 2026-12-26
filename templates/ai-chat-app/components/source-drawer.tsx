"use client";

import {
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "glowyx-ui";
import { fileHref } from "@/content/site";
import type { Source } from "@/lib/types";
import { usePaper } from "@/lib/use-paper";
import { PassageText } from "./passage-text";

interface SourceDrawerProps {
  source: Source | undefined;
  open: boolean;
  onClose: () => void;
}

/** The passage that an answer points to, beside the answer, so that nobody loses their place for looking it up. */
export function SourceDrawer({ source, open, onClose }: SourceDrawerProps) {
  const file = source?.file;
  const paper = usePaper(file?.id ?? null);
  const passage = paper?.passages.find(({ at }) => at === file?.at);

  return (
    <Drawer open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DrawerContent scroll="body">
        <DrawerHeader>
          <DrawerTitle>{passage?.heading ?? source?.place ?? source?.title}</DrawerTitle>
          <DrawerDescription>{source?.title}</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          {passage && paper ? (
            <PassageText text={passage.text} isMarkdown={paper.isMarkdown} />
          ) : (
            <p>
              {paper === null
                ? "This file isn't in this browser any more. The answer quoted it like this:"
                : "The file has changed since. The answer quoted it like this:"}
              <q className="mt-3 block">{source?.quote}</q>
            </p>
          )}
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose render={<Button variant="ghost" />}>Close</DrawerClose>
          {paper && file && (
            <Button nativeButton={false} render={<a href={fileHref(file.id, file.at)} />}>
              Open the whole file
            </Button>
          )}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
