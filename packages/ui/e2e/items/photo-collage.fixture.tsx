import { PhotoCollage } from "glowyx-ui";

const photos = ["#a33", "#373", "#337", "#a73", "#737", "#377", "#555"].map((color, i) => ({
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><path fill="${color}" d="M0 0h600v400H0z"/></svg>`,
  )}`,
  alt: `Photo ${i + 1}`,
}));

export function Counts() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {[480, 200].map((width) =>
        [2, 3, 4, 5, 7].map((count) => (
          <div key={`${width} ${count}`} style={{ width }} data-testid={`${width}-${count}`}>
            <PhotoCollage photos={photos.slice(0, count)} max={5} onPhotoClick={() => {}} />
          </div>
        )),
      )}
      <div style={{ width: 480 }} data-testid="feature">
        <PhotoCollage photos={photos} layout="feature" gap="md" />
      </div>
    </div>
  );
}
