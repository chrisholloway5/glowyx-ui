import { Parameter, ParameterList } from "glowyx-ui";

export default function ParameterListElements() {
  return (
    <ParameterList layout="stacked" size="sm" className="max-w-md">
      <Parameter
        id="port"
        name="PORT"
        type="number"
        default={3000}
        description="Where the server listens."
      />
      <Parameter
        id="log"
        name="LOG"
        type='"quiet" | "info" | "debug"'
        default="info"
        description={
          <>
            How much it writes. With <strong>debug</strong> also what stands in each request, so not
            where customers are.
          </>
        }
      />
      <Parameter
        id="database"
        name="DATABASE_URL"
        type="string"
        required
        description="The address of the database, with name and password."
      />
    </ParameterList>
  );
}
