"use client";

import { forwardRef } from "react";
import { type ShareFrame, ShareFrameContext } from "../../lib/share-frame.js";
import { Menu, MenuContent, MenuItem, MenuLinkItem, MenuTrigger } from "./menu.js";
import { ShareActions, type ShareActionsProps } from "./share-actions.js";

/** It has the props of ShareActions, but for the direction: in a menu there is one. */
export type ShareMenuProps = Omit<ShareActionsProps, "layout">;

const menu: ShareFrame = {
  Item: MenuItem,
  LinkItem: MenuLinkItem,
  draw: (trigger, rows) => (
    <Menu>
      <MenuTrigger data-slot="share-actions-trigger" render={trigger} />
      <MenuContent align="end" className="print:hidden">
        {rows}
      </MenuContent>
    </Menu>
  ),
};

/** The ways to pass a page on, in a menu that one button opens. */
export const ShareMenu = forwardRef<HTMLElement, ShareMenuProps>(function ShareMenu(props, ref) {
  return (
    <ShareFrameContext.Provider value={menu}>
      <ShareActions {...props} ref={ref} />
    </ShareFrameContext.Provider>
  );
});
