"use client";

import {
  createMediaStore,
  MediaControls,
  MediaElement,
  MediaFullscreen,
  MediaPlay,
  MediaPlayer,
  MediaSeek,
  MediaTime,
  parseVtt,
  Transcript,
  useObjectUrl,
} from "glowyx-ui";
import { useState } from "react";

/** Drawn here so that nothing has to be loaded. Yours is a file: poster="/harbour.jpg". */
const picture = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><defs><linearGradient id="s" x2="0" y2="1"><stop stop-color="#1d2b53"/><stop offset=".7" stop-color="#c9738a"/><stop offset="1" stop-color="#f7c59f"/></linearGradient></defs><path fill="url(#s)" d="M0 0h960v340H0z"/><circle cx="640" cy="300" r="46" fill="#ffe9c4"/><path fill="#2c3f73" d="M0 340h960v200H0z"/><path fill="#ffe9c4" opacity=".5" d="M580 356h120v6H580zM560 380h160v6H560zM600 406h80v6h-80z"/><path fill="#16203f" d="M0 340l120-70 90 40 110-90 160 120z"/><path fill="#f7f1e6" d="M300 300l70 110H300z"/><path fill="#e2684a" d="M290 320l-50 90h50z"/><path fill="#0f1730" d="M220 420h180l-26 40H244z"/></svg>',
)}`;

/**
 * Ninety seconds of the sea under a still picture, made here so that nothing has to be loaded. Yours is
 * a film: src="/harbour.mp4".
 */
function makeSound() {
  const samples = Uint8Array.from(
    { length: 720_000 },
    (_, i) => 128 + (Math.random() - 0.5) * (30 + 25 * Math.sin(i / 9000)),
  );
  const { length } = samples;
  const head = ["RIFF", Uint32Array.of(36 + length), "WAVEfmt ", Uint32Array.of(16)];
  const format = [Uint16Array.of(1, 1), Uint32Array.of(8000, 8000), Uint16Array.of(1, 8)];
  return new Blob([...head, ...format, "data", Uint32Array.of(length), samples], {
    type: "audio/wav",
  });
}

/** The text of a caption file. Read yours on the server, and the page has the words from the start. */
const cues = parseVtt(`WEBVTT

00:00.500 --> 00:05.000
Before dawn there is only one light on the water.

00:05.000 --> 00:10.000
It belongs to the oldest boat in Saltmere.

00:10.000 --> 00:16.000
She was built here, sixty years ago, out of larch and oak.

00:18.000 --> 00:24.000
By seven the others follow, one after the other.

00:24.000 --> 00:31.000
Nobody calls. They know the order by heart.

00:33.000 --> 00:41.000
The tide turns at nine, and with it the wind.

00:41.000 --> 00:50.000
Whoever isn’t back by then waits outside until noon.

00:52.000 --> 01:02.000
Today all eleven are in. Joren counts them twice.

01:02.000 --> 01:12.000
Then he puts out the lamp, and the gulls take over the pier.`);

export default function TranscriptBesideAVideo() {
  const [sound] = useState(makeSound);
  const [store] = useState(createMediaStore);

  return (
    <div className="grid w-full max-w-4xl gap-4 md:grid-cols-[3fr_2fr]">
      <MediaPlayer label="The harbour at Saltmere" store={store} duration={90}>
        <MediaElement src={useObjectUrl(sound)} poster={picture} />
        <MediaControls>
          <MediaSeek className="basis-full" />
          <MediaPlay />
          <MediaTime />
          <MediaFullscreen className="ms-auto" />
        </MediaControls>
      </MediaPlayer>
      <Transcript cues={cues} store={store} maxHeight="17rem" />
    </div>
  );
}
