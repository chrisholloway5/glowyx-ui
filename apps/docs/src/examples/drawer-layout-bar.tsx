"use client";

import {
  Button,
  Drawer,
  DrawerBar,
  DrawerBody,
  DrawerContent,
  DrawerTrigger,
  IconButton,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  OverflowList,
  TooltipProvider,
} from "glowyx-ui";
import {
  Archive,
  ChevronDown,
  ChevronUp,
  Ellipsis,
  Forward,
  type LucideIcon,
  Printer,
  Reply,
} from "lucide-react";
import { useState } from "react";

const messages = [
  {
    title: "The kiln is free from Thursday",
    text: "We took the last pots out this morning. If you want the next firing, tell me how many shelves you need.",
  },
  {
    title: "Keys for the back door, and who has them at the moment",
    text: "There are four. I know where three of them are. Could everybody look through their winter coats?",
  },
  {
    title: "New clay",
    text: "Two hundred kilos of the dark stoneware came in. It is under the stairs, behind the bicycles.",
  },
];

const actions: { name: string; icon: LucideIcon }[] = [
  { name: "Reply", icon: Reply },
  { name: "Forward", icon: Forward },
  { name: "Archive", icon: Archive },
  { name: "Print", icon: Printer },
];

export default function DrawerLayoutBar() {
  const [at, setAt] = useState(0);
  const message = messages[at];
  return (
    <Drawer>
      <DrawerTrigger render={<Button variant="outline" />}>Open the messages</DrawerTrigger>
      <DrawerContent size="lg" scroll="body">
        <DrawerBar
          divided
          start={
            <TooltipProvider>
              <IconButton
                size="sm"
                label="Previous"
                disabled={at === 0}
                onClick={() => setAt(at - 1)}
              >
                <ChevronUp />
              </IconButton>
              <IconButton
                size="sm"
                label="Next"
                disabled={at === messages.length - 1}
                onClick={() => setAt(at + 1)}
              >
                <ChevronDown />
              </IconButton>
            </TooltipProvider>
          }
          end={
            <OverflowList
              items={actions}
              getKey={({ name }) => name}
              min={0}
              gap={1}
              role="group"
              aria-label="This message"
              more={(hidden) => (
                <Menu>
                  <MenuTrigger
                    render={<Button variant="ghost" size="icon-sm" />}
                    aria-label={`${hidden.length} more actions`}
                  >
                    <Ellipsis aria-hidden="true" />
                  </MenuTrigger>
                  <MenuContent align="end">
                    {hidden.map(({ name, icon: Icon }) => (
                      <MenuItem key={name}>
                        <Icon aria-hidden="true" />
                        {name}
                      </MenuItem>
                    ))}
                  </MenuContent>
                </Menu>
              )}
            >
              {({ name, icon: Icon }) => (
                <Button variant="ghost" size="icon-sm" aria-label={name}>
                  <Icon aria-hidden="true" />
                </Button>
              )}
            </OverflowList>
          }
        >
          {message?.title}
        </DrawerBar>
        <DrawerBody className="py-5 text-sm leading-relaxed">{message?.text}</DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
