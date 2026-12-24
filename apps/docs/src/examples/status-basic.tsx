import { Status } from "glowyx-ui";

export default function StatusBasic() {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-3">
      <Status tone="success">Delivered</Status>
      <Status tone="progress">On its way</Status>
      <Status tone="warning">Delayed</Status>
      <Status tone="error">Returned</Status>
      <Status>Not sent yet</Status>
    </div>
  );
}
