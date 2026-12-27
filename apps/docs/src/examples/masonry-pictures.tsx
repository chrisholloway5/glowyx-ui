import { Masonry, SamplePicture } from "glowyx-ui";

// The width and the height of each file. They give a picture its room before it is loaded.
const pictures = [
  { scene: "harbour", label: "The harbour in the morning", shape: "3 / 4" },
  { scene: "hills", label: "Hills behind the village", shape: "3 / 2" },
  { scene: "facade", label: "The house with the blue door", shape: "4 / 5" },
  { scene: "street", label: "The street to the market", shape: "1 / 1" },
  { scene: "dish", label: "Lunch at the quay", shape: "4 / 3" },
  { scene: "room", label: "Our room", shape: "3 / 2" },
  { scene: "studio", label: "The potter's studio", shape: "3 / 4" },
  { scene: "portrait", label: "Ines, who showed us around", shape: "1 / 1" },
] as const;

export default function MasonryPictures() {
  return (
    <Masonry columns={{ base: 2, md: 3 }} gap={2}>
      {pictures.map(({ scene, label, shape }, at) => (
        <div key={label} className="overflow-hidden rounded-lg" style={{ aspectRatio: shape }}>
          <SamplePicture scene={scene} seed={at + 1} label={label} />
        </div>
      ))}
    </Masonry>
  );
}
