import {
  Heading,
  ImageCover,
  ImageCoverContent,
  LinkOverlay,
  SamplePicture,
  Text,
} from "glowyx-ui";

const rooms = [
  { id: "studio", scene: "studio", name: "The studio", people: "For two to six people" },
  { id: "stage", scene: "stage", name: "The small stage", people: "For up to eighty guests" },
  { id: "living-room", scene: "room", name: "The living room", people: "For a quiet talk" },
] as const;

export default function ImageCoverLink() {
  return (
    <div className="@container w-full">
      <ul className="grid @2xl:grid-cols-3 @md:grid-cols-2 gap-4">
        {rooms.map((room) => (
          <li key={room.id}>
            <ImageCover zoomOnHover picture={<SamplePicture scene={room.scene} label="" />}>
              <ImageCoverContent className="gap-0.5">
                <Heading level={3} size="title-sm">
                  <LinkOverlay href={`#${room.id}`}>{room.name}</LinkOverlay>
                </Heading>
                <Text size="body-sm">{room.people}</Text>
              </ImageCoverContent>
            </ImageCover>
          </li>
        ))}
      </ul>
    </div>
  );
}
