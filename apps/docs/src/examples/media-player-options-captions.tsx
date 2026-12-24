"use client";

import {
  MediaCaptions,
  MediaCaptionsToggle,
  MediaControls,
  MediaElement,
  MediaFeedback,
  MediaFullscreen,
  MediaPlay,
  MediaPlayer,
  MediaSeek,
  MediaSettings,
  MediaTime,
  MediaVolume,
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

/** Yours are files: src="/harbour.en.vtt". */
const asFile = (captions: string) => `data:text/vtt,${encodeURIComponent(captions)}`;

const english = asFile(`WEBVTT

00:00.000 --> 00:06.000
<v Mara>Before dawn there is only <i>one</i> light on the water.

00:06.000 --> 00:12.000
<v Joren>That is my father. He never waits for the others.

00:12.000 --> 01:30.000
Gulls over the pier.`);

const german = asFile(`WEBVTT

00:00.000 --> 00:06.000
<v Mara>Vor der Dämmerung ist nur <i>ein</i> Licht auf dem Wasser.

00:06.000 --> 00:12.000
<v Joren>Das ist mein Vater. Er wartet nie auf die anderen.

00:12.000 --> 01:30.000
Möwen über dem Steg.`);

export default function MediaPlayerOptionsCaptions() {
  const [sound] = useState(makeSound);

  return (
    <MediaPlayer label="The harbour at Saltmere" className="max-w-2xl">
      <MediaElement
        src={useObjectUrl(sound)}
        poster={picture}
        tracks={[
          { src: english, srcLang: "en", label: "English", default: true },
          { src: german, srcLang: "de", label: "Deutsch" },
        ]}
      />
      <MediaControls>
        <MediaSeek className="basis-full" />
        <MediaPlay />
        <MediaVolume slider={false} />
        <MediaTime className="@max-xs/controls:hidden" />
        <MediaCaptionsToggle className="ms-auto" />
        <MediaSettings />
        <MediaFullscreen className="@max-xs/controls:hidden" />
      </MediaControls>
      <MediaCaptions />
      <MediaFeedback />
    </MediaPlayer>
  );
}
