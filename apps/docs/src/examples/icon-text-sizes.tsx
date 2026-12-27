import { Heading, IconText, Text } from "glowyx-ui";
import { SproutIcon } from "lucide-react";

export default function IconTextSizes() {
  return (
    <div className="grid gap-4">
      <Heading level={3} size="title-xl">
        <IconText icon={<SproutIcon />} iconTone="success">
          Kitchen garden
        </IconText>
      </Heading>
      {(["body-lg", "body", "body-sm", "caption"] as const).map((size) => (
        <Text key={size} size={size}>
          <IconText icon={<SproutIcon />} iconTone="success">
            Sow outdoors from April
          </IconText>
        </Text>
      ))}
    </div>
  );
}
