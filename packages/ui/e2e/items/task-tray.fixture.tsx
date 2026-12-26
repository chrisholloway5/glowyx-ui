import { Button, TaskTray, TaskTrayProvider, useTaskTray } from "glowyx-ui";

function Page() {
  const { add, run, update } = useTaskTray();
  return (
    <>
      <Button
        onClick={() => {
          for (let i = 1; i <= 30; i += 1) {
            add({
              id: `${i}`,
              title: `Photo ${i}.jpg`,
              onCancel: () => update(`${i}`, { status: "canceled" }),
            });
          }
        }}
      >
        Add thirty
      </Button>
      <Button onClick={() => update("1", { status: "done" })}>End the first</Button>
      <Button
        onClick={() =>
          run({ title: "Film.mp4" }, ({ signal }) => {
            return new Promise((_, reject) => {
              signal.addEventListener("abort", () => reject(signal.reason));
            });
          })
        }
      >
        Start a film
      </Button>
    </>
  );
}

export function App() {
  return (
    <TaskTrayProvider>
      <Page />
      <TaskTray />
    </TaskTrayProvider>
  );
}
