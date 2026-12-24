import {
  ListDetail,
  ListDetailBack,
  ListDetailContent,
  ListDetailEmpty,
  ListDetailList,
  SkeletonText,
} from "glowyx-ui";
import type { CombinationOf } from "../content/item.ts";
import type listDetail from "../content/items/list-detail.ts";

const rooms = ["Workshop", "Long table", "Attic"];

export default function ListDetailVariant({ variant, state }: CombinationOf<typeof listDetail>) {
  const chosen = state !== "empty";
  return (
    <ListDetail
      open={chosen}
      variant={variant}
      listWidth="9rem"
      narrowBelow="sm"
      className="h-48 w-150 max-w-full text-sm"
    >
      <ListDetailList label="Rooms">
        <ul className="p-1.5">
          {rooms.map((room, i) => (
            <li key={room}>
              <button
                type="button"
                aria-current={chosen && i === 0}
                className="min-h-9 w-full rounded-md px-3 text-start font-medium hover:bg-muted focus-visible:outline-hidden focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset aria-current:bg-muted forced-colors:aria-current:underline"
              >
                {room}
              </button>
            </li>
          ))}
        </ul>
      </ListDetailList>
      <ListDetailContent label="Room" loading={state === "loading"}>
        {chosen ? (
          <div className="p-4">
            <ListDetailBack label="Rooms" className="-ms-2 mb-2" />
            {state === "loading" ? (
              <SkeletonText lines={2} className="max-w-48" />
            ) : (
              <>
                <h3 className="font-semibold text-base">Workshop</h3>
                <p>Twelve people, a sink and good light.</p>
              </>
            )}
          </div>
        ) : (
          <ListDetailEmpty>Choose a room.</ListDetailEmpty>
        )}
      </ListDetailContent>
    </ListDetail>
  );
}
