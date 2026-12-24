import { CircularProgress, CircularProgressLabel, CircularProgressValue } from "glowyx-ui";

export default function CircularProgressBasic() {
  return (
    <CircularProgress value={68} size="lg">
      <CircularProgressValue />
      <CircularProgressLabel>Uploading photos</CircularProgressLabel>
    </CircularProgress>
  );
}
