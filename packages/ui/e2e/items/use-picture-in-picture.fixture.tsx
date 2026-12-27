import { usePictureInPicture } from "glowyx-ui";
import { useEffect, useRef, useState } from "react";

/** A film of one picture, so that nothing has to be loaded. */
function Film({ name }: { name: string }) {
  const video = useRef<HTMLVideoElement>(null);
  const { supported, active, enter, leave, toggle } = usePictureInPicture(video);
  const [got, setGot] = useState("");
  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.getContext("2d")?.fillRect(0, 0, 300, 150);
    if (video.current) video.current.srcObject = canvas.captureStream?.() ?? null;
  }, []);
  return (
    <fieldset aria-label={name}>
      <video ref={video} muted autoPlay playsInline />
      <button type="button" onClick={async () => setGot(String(await enter()))}>
        Enter
      </button>
      <button type="button" onClick={leave}>
        Leave
      </button>
      <button type="button" onClick={toggle}>
        Toggle
      </button>
      <output>{`${supported ? "can" : "can't"}, ${active ? "small" : "page"}, ${got}`}</output>
    </fieldset>
  );
}

export function Page() {
  const [isThere, setThere] = useState(true);
  return (
    <>
      <Film name="First" />
      {isThere && <Film name="Second" />}
      <button type="button" onClick={() => setThere(false)}>
        Away
      </button>
    </>
  );
}
