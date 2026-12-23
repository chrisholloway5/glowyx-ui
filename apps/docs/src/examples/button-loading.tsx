import { Button } from "glowyx-ui";
import { Upload } from "lucide-react";

export default function ButtonLoading() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button loading>Saving</Button>
      <Button variant="outline" loading>
        <Upload aria-hidden="true" />
        Uploading
      </Button>
    </div>
  );
}
