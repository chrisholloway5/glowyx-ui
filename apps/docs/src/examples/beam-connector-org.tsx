import { BeamConnector, BeamConnectorLine, BeamConnectorNode } from "glowyx-ui";

const teams = ["Design", "Build", "Support"];

const box =
  "min-w-0 wrap-break-word rounded-xl border border-border bg-card px-2 py-2.5 text-center text-sm shadow-xs sm:px-5";

export default function BeamConnectorOrg() {
  return (
    <BeamConnector
      label="Who works with whom"
      className="flex w-full max-w-lg flex-col items-center gap-14"
    >
      <BeamConnectorNode id="Product" className={box}>
        Product
      </BeamConnectorNode>
      <div className="grid w-full grid-cols-3 gap-2 sm:gap-10">
        {teams.map((team) => (
          <BeamConnectorNode key={team} id={team} className={box}>
            {team}
          </BeamConnectorNode>
        ))}
      </div>
      {teams.map((team) => (
        <BeamConnectorLine
          key={team}
          from="Product"
          to={team}
          shape="step"
          fromSide="bottom"
          toSide="top"
          flow="none"
        />
      ))}
    </BeamConnector>
  );
}
