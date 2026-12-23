import { ScrollArea } from "glowyx-ui";

const releases = Array.from({ length: 40 }, (_, index) => `v2.${40 - index}`);

export default function ScrollAreaBasic() {
  return (
    <ScrollArea className="h-72 w-48 rounded-md border border-border">
      <div className="p-4">
        <h4 className="mb-4 font-medium text-sm leading-none">Releases</h4>
        {releases.map((release) => (
          <div key={release} className="border-border border-b py-2 text-sm last:border-b-0">
            {release}
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
