import { VideoThumbnail } from "glowyx-ui";

/** A bean on its way up, drawn here so that nothing has to be loaded. */
const day = (height: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><path fill="#dcebf7" d="M0 0h640v360H0z"/><circle cx="${120 + height * 1.6}" cy="80" r="30" fill="#ffe2a0"/><path fill="none" stroke="#4f8a4c" stroke-width="12" stroke-linecap="round" d="M320 280q${height / 8}-${height / 2} 0-${height}"/><g fill="#6fae5f"><ellipse cx="${320 - height / 5}" cy="${280 - height}" rx="${height / 5}" ry="${height / 11}"/><ellipse cx="${320 + height / 5}" cy="${280 - height}" rx="${height / 5}" ry="${height / 11}"/></g><path fill="#6b4a35" d="M0 276h640v84H0z"/></svg>`,
  )}`;

// Yours come from the file of preview pictures that your player uses: parseVtt(await response.text()).
const thumbnails = [30, 60, 95, 130, 165, 195].map((height, index) => ({
  id: `day-${index}`,
  start: index * 14,
  end: index * 14 + 14,
  text: day(height),
}));

export default function VideoThumbnailPreview() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-2">
      <VideoThumbnail
        src={day(195)}
        title="Twelve days of a bean"
        href="#bean"
        duration={84}
        preview={{ thumbnails }}
      />
      <p className="font-medium text-sm">Twelve days of a bean</p>
      <p className="text-muted-foreground text-sm">Rest the pointer on the picture.</p>
    </div>
  );
}
