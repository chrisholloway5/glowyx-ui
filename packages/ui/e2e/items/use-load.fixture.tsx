import { useLoad } from "glowyx-ui";
import { useState } from "react";

async function ask(url: string, signal: AbortSignal) {
  const answer = await fetch(url, { signal });
  if (!answer.ok) throw new Error("no");
  return answer.text();
}

function Part({ room }: { room: string }) {
  const { data, status } = useLoad(`room:${room}`, ({ signal }) =>
    ask(`/api/rooms/${room}`, signal),
  );
  return (
    <p>
      {status} {data}
    </p>
  );
}

export function Rooms() {
  const [room, setRoom] = useState("north");
  return (
    <>
      <Part room={room} />
      <Part room={room} />
      <button type="button" onClick={() => setRoom("south")}>
        South
      </button>
    </>
  );
}
