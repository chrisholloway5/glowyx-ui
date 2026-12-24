import {
  PickupPicker,
  PickupPickerItem,
  PickupPickerList,
  PickupPickerMap,
  PickupPickerSearch,
  type PickupPlace,
} from "glowyx-ui";
import { createRoot } from "react-dom/client";

const allDay = [{ start: "00:00", end: "00:00" }];
const week = { 0: allDay, 1: allDay, 2: allDay, 3: allDay, 4: allDay, 5: allDay, 6: allDay };

const places: PickupPlace[] = Array.from({ length: 12 }, (_, i) => ({
  id: `p${i}`,
  name: `Place ${i}`,
  address: `${i} Mill Lane`,
  distance: 300 * (i + 1),
  ...(i !== 3 && { hours: { timeZone: "Europe/Vienna", week } }),
  ...(i === 1 && { stock: "out-of-stock" as const }),
}));

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <main style={{ padding: 8 }}>
      <PickupPicker
        places={places}
        units="km"
        locale="en-GB"
        onLocate={() => {}}
        onSearch={() => {}}
      >
        <PickupPickerSearch />
        <PickupPickerList>
          {(place) => (
            <PickupPickerItem place={place}>
              {(place.id === "p2" || place.id === "p3") && (
                <a href={`#way-${place.id}`}>Way to {place.name}</a>
              )}
            </PickupPickerItem>
          )}
        </PickupPickerList>
        <PickupPickerMap>
          {({ places, onValueChange }) =>
            places.map(({ id, name }) => (
              <button key={id} type="button" onClick={() => onValueChange(id)}>
                Pin {name}
              </button>
            ))
          }
        </PickupPickerMap>
      </PickupPicker>
      <div style={{ height: 1500 }} />
    </main>,
  );
