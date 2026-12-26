import { LinkPreview, Message, MessageContent, SamplePicture } from "glowyx-ui";

export default function LinkPreviewBasic() {
  return (
    <div className="w-full max-w-xl">
      <Message from="assistant">
        <MessageContent>High water is at 7:42 on Saturday. The whole month is here:</MessageContent>
        <LinkPreview
          className="max-w-md"
          href="https://harbour.example/tides/march"
          title="Tide tables for March"
          description="High and low water at the north quay for every day of the month, with the times of the moon."
          site="Harbour Office"
          image={<SamplePicture scene="harbour" label="" />}
        />
      </Message>
    </div>
  );
}
