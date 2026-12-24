import { FitText } from "glowyx-ui";

export default function FitTextPoster() {
  return (
    <div className="w-full max-w-72 rounded-xl bg-primary p-6 text-primary-foreground">
      <FitText eachLine render={<h2 />} weight="bold">
        {"Harbour\nnight swim\n21 June"}
      </FitText>
      <p className="mt-5 text-sm">Meet at the old crane at half past nine. Bring a towel.</p>
    </div>
  );
}
