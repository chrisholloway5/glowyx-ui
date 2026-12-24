import { Avatar, AvatarFallback, Indicator } from "glowyx-ui";

export default function IndicatorOnAnAvatar() {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Indicator dot tone="success" position="bottom-end" label="online">
        <Avatar size="lg">
          <AvatarFallback>MO</AvatarFallback>
        </Avatar>
      </Indicator>
      <Indicator dot tone="warning" position="bottom-end" label="away">
        <Avatar size="lg">
          <AvatarFallback>JK</AvatarFallback>
        </Avatar>
      </Indicator>
      <Indicator count={2} tone="brand" shape="square" inset={3} label="2 requests">
        <Avatar size="lg" shape="square">
          <AvatarFallback>N</AvatarFallback>
        </Avatar>
      </Indicator>
    </div>
  );
}
