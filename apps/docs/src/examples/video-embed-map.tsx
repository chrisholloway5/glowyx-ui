import { VideoEmbed } from "glowyx-ui";

export default function VideoEmbedMap() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <VideoEmbed
        kind="map"
        ratio={4 / 3}
        src="https://www.openstreetmap.org/export/embed.html?bbox=10.7355%2C59.9085%2C10.7665%2C59.9225&layer=mapnik"
        href="https://www.openstreetmap.org/#map=16/59.9155/10.7510"
        title="Where the ferry leaves"
      />
      {/* What people need in any case is written out: not everybody opens the map. */}
      <p className="text-muted-foreground text-sm">
        The ferry leaves from the quay below the town hall, five minutes from the tram.
      </p>
    </div>
  );
}
