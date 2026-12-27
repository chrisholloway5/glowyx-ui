import {
  AnimatedCloudUploadIcon,
  AnimatedDownloadIcon,
  AnimatedShareIcon,
  Button,
} from "glowyx-ui";

export default function AnimatedTransfersFiles() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button>
        <AnimatedDownloadIcon />
        Download the map
      </Button>
      <Button variant="outline">
        <AnimatedCloudUploadIcon look="duotone" />
        Add photos
      </Button>
      <Button variant="ghost">
        <AnimatedShareIcon look="duotone" />
        Share
      </Button>
    </div>
  );
}
