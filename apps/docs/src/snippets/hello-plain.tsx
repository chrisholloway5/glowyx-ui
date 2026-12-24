import { Aurora, Button, GradientText } from "glowyx-ui";

export default function App() {
  return (
    <main
      style={{
        position: "relative",
        isolation: "isolate",
        display: "grid",
        placeContent: "center",
        justifyItems: "center",
        minHeight: "100dvh",
      }}
    >
      <Aurora />
      <h1>
        It <GradientText>glows</GradientText>
      </h1>
      <Button>Carry on</Button>
    </main>
  );
}
