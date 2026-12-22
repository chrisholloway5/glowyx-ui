import { Button } from "glowyx-ui";

export default function ButtonLoading() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button loading>Saving</Button>
      <Button variant="outline" loading>
        Uploading
      </Button>
    </div>
  );
}
