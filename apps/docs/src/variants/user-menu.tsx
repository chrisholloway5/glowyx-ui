import { UserMenu, UserMenuTrigger } from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type userMenu from "../content/items/user-menu.ts";

export default function UserMenuVariant({ state, ...look }: CombinationOf<typeof userMenu>) {
  return (
    <div className="w-64 max-w-full">
      <UserMenu
        name="Ada Berg"
        email="ada.berg@example.com"
        loading={state === "loading"}
        mark={<span className="bg-success" />}
        markLabel="Online"
      >
        <UserMenuTrigger {...look} collapsed={state === "collapsed"} />
      </UserMenu>
    </div>
  );
}
