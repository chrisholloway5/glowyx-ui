"use client";

import {
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Message,
  MessageAction,
  MessageActionCopy,
  MessageActionRating,
  MessageActions,
  MessageContent,
  MessageFooter,
} from "glowyx-ui";
import { BookmarkIcon, EllipsisIcon, FileTextIcon, FlagIcon } from "lucide-react";
import { useState } from "react";

const answer =
  "The ferry leaves at 7:10 and 14:30, and takes fifty minutes. Buy the ticket on board, and be there a quarter of an hour early with a bicycle.";

export default function MessageActionsMore() {
  const [saved, setSaved] = useState(false);
  const [reported, setReported] = useState(false);
  return (
    <div className="w-full max-w-xl">
      <Message from="assistant">
        <MessageContent>{answer}</MessageContent>
        <MessageFooter className="-ms-2">
          <MessageActions>
            <MessageActionCopy text={answer} />
            <MessageActionRating />
            <MessageAction
              label="Save"
              icon={<BookmarkIcon aria-hidden="true" />}
              pressed={saved}
              onPressedChange={setSaved}
            />
            <Menu>
              <MessageAction
                label="More"
                icon={<EllipsisIcon aria-hidden="true" />}
                render={<MenuTrigger />}
              />
              <MenuContent align="start">
                <MenuItem>
                  <FileTextIcon aria-hidden="true" />
                  Export as a document
                </MenuItem>
                <MenuSeparator />
                <MenuItem disabled={reported} onClick={() => setReported(true)}>
                  <FlagIcon aria-hidden="true" />
                  {reported ? "Reported" : "Report"}
                </MenuItem>
              </MenuContent>
            </Menu>
          </MessageActions>
        </MessageFooter>
      </Message>
    </div>
  );
}
