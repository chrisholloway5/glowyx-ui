import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CircularProgress,
  CircularProgressValue,
} from "glowyx-ui";

export default function CircularProgressShapes() {
  return (
    <div className="flex w-full flex-wrap justify-center gap-4">
      <Card className="w-56">
        <CardHeader>
          <CardTitle id="course">Course</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-3 text-sm">
          <CircularProgress value={60} shape="arc" size="xl" aria-labelledby="course">
            <CircularProgressValue />
          </CircularProgress>
          <p className="text-muted-foreground">6 of 10 lessons</p>
        </CardContent>
      </Card>
      <Card className="w-56">
        <CardHeader>
          <CardTitle id="storage">Storage move</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-3 text-sm">
          <CircularProgress
            value={35}
            shape="half"
            size="xl"
            tone="info"
            className="w-36"
            aria-labelledby="storage"
          >
            <CircularProgressValue className="text-2xl" />
          </CircularProgress>
          <p className="text-muted-foreground">28 of 80 GB</p>
        </CardContent>
      </Card>
    </div>
  );
}
