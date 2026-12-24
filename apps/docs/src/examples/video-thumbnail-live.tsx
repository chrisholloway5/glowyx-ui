import { VideoThumbnail } from "glowyx-ui";

/** Drawn here so that nothing has to be loaded. Yours are files. */
const hall = (light: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><path fill="#1f2340" d="M0 0h640v360H0z"/><path fill="${light}" opacity=".35" d="M200 0L70 300h260zM440 0L310 300h260z"/><path fill="${light}" d="M180 0h40l-10 22h-20zM420 0h40l-10 22h-20z"/><path fill="#0f1226" d="M0 290h640v70H0z"/><path fill="#3a4070" d="M140 262h360v30H140z"/><path fill="#d9a066" d="M300 170c34-8 44 20 34 44 14 20 6 50-22 50s-36-30-22-50c-8-22-2-40 10-44zM318 90h8v90h-8z"/></svg>`,
  )}`;

export default function VideoThumbnailLive() {
  return (
    <div className="grid w-full max-w-2xl gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <VideoThumbnail
          src={hall("#ffd27a")}
          title="Lunch concert: cello suites"
          href="#cello"
          status="live"
          playMark="always"
        />
        <p className="font-medium text-sm">Lunch concert: cello suites</p>
      </div>
      <div className="flex flex-col gap-2">
        <VideoThumbnail
          src={hall("#8fb4ff")}
          title="Evening concert: string quartet"
          href="#quartet"
          status="upcoming"
          statusLabel="Today, 19:30"
        />
        <p className="font-medium text-sm">Evening concert: string quartet</p>
      </div>
    </div>
  );
}
