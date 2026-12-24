import { Aurora, Button, GradientText } from "glowyx-ui";

export default function App() {
  return (
    <main className="relative isolate grid min-h-dvh place-content-center justify-items-center gap-6 p-6">
      <Aurora />
      <h1 className="text-center font-bold text-4xl tracking-tight">
        It <GradientText>glows</GradientText>
      </h1>
      <Button>Carry on</Button>
    </main>
  );
}
