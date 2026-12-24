import { Field, FieldLabel, VoicePicker } from "glowyx-ui";

const number = (n: number) =>
  String.fromCharCode(n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255);

/** Three hummed syllables, made here so that nothing has to be loaded. Yours is a file: "/voices/aria.mp3". */
function hum(pitch: number) {
  const samples = Array.from({ length: 9600 }, (_, i) => {
    const time = i / 8000;
    const syllable = Math.sin(Math.PI * ((time * 2.5) % 1)) ** 0.7;
    const turn = 2 * Math.PI * (pitch * time + Math.sin(time * 9) * 0.8);
    const voice = Math.sin(turn) + Math.sin(turn * 2) * 0.5 + Math.sin(turn * 3) * 0.3;
    return Math.round(128 + 55 * syllable * voice);
  });
  const { length } = samples;
  const format = `${number(16)}\x01\0\x01\0${number(8000)}${number(8000)}\x01\0\x08\0`;
  const head = `RIFF${number(36 + length)}WAVEfmt ${format}data${number(length)}`;
  return `data:audio/wav;base64,${btoa(head + String.fromCharCode(...samples))}`;
}

const voices = [
  { id: "aria", name: "Aria", lang: "en-GB", description: "Warm and unhurried" },
  { id: "bruno", name: "Bruno", lang: "de-DE", description: "Deep, for long texts" },
  { id: "chika", name: "Chika", lang: "ja-JP", description: "Bright and clear" },
  { id: "dara", name: "Dara", lang: "en-IE", description: "Friendly, a little quick" },
  { id: "elif", name: "Elif", lang: "tr-TR", description: "Calm, for instructions" },
  { id: "femi", name: "Femi", lang: "en-NG", description: "Lively, for stories" },
].map((voice, i) => ({ ...voice, sampleUrl: hum([210, 105, 250, 190, 225, 130][i] ?? 200) }));

export default function VoicePickerBasic() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Voice</FieldLabel>
      <VoicePicker voices={voices} defaultValue="aria" name="voice" />
    </Field>
  );
}
