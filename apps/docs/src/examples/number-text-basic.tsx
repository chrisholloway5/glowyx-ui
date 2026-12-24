import { NumberText } from "glowyx-ui";

export default function NumberTextBasic() {
  return (
    <dl className="grid w-full max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-3 text-sm [&_dd]:text-end [&_dd]:font-medium [&_dt]:text-muted-foreground">
      <dt>Trips logged</dt>
      <dd>
        <NumberText value={48210} />
      </dd>
      <dt>Steps counted</dt>
      <dd>
        <NumberText value={1284000} compact />
      </dd>
      <dt>Trips by bike</dt>
      <dd>
        <NumberText value={0.42} percent />
      </dd>
      <dt>Longest trip</dt>
      <dd>
        <NumberText value={128.4} unit="kilometer" />
      </dd>
      <dt>Photos</dt>
      <dd>
        <NumberText value={12440000} bytes="decimal" />
      </dd>
    </dl>
  );
}
