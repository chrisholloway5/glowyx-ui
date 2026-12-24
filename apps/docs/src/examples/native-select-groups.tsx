import { Field, FieldLabel, NativeSelect, NativeSelectGroup, NativeSelectOption } from "glowyx-ui";

const zones = {
  Africa: ["Cairo", "Lagos", "Nairobi"],
  America: ["Bogota", "Chicago", "Toronto"],
  Asia: ["Dubai", "Kolkata", "Tokyo"],
  Europe: ["Athens", "Lisbon", "Warsaw"],
};

export default function NativeSelectGroups() {
  return (
    <Field name="zone" className="w-full max-w-sm">
      <FieldLabel>Time zone</FieldLabel>
      <NativeSelect defaultValue="Europe/Lisbon">
        {Object.entries(zones).map(([continent, cities]) => (
          <NativeSelectGroup key={continent} label={continent}>
            {cities.map((city) => (
              <NativeSelectOption key={city} value={`${continent}/${city}`}>
                {city}
              </NativeSelectOption>
            ))}
          </NativeSelectGroup>
        ))}
      </NativeSelect>
    </Field>
  );
}
