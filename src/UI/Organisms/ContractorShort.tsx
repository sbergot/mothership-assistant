import { Contractor } from "Rules/types";
import { Rating, Gauge } from "UI/Molecules";

interface Props {
  contractor: Contractor;
  onTitleClick(): void;
}

export function ContractorShort({ contractor, onTitleClick }: Props) {
  return (
    <div className="rounded-lg bg-mother-2 flex flex-col gap-2">
      <div
        className="rounded-md bg-mother-6 text-mother-1 text-center text-xs font-bold px-2 py-2 cursor-pointer hover:bg-mother-5"
        onClick={onTitleClick}
      >
        {contractor.name}
      </div>
      <div className="p-2">
        <div className="flex justify-center gap-4">
          <Rating title="Combat" value={contractor.combat} />
          <Rating title="Instinct" value={contractor.instinct} />
          <Rating title="Loyalty" value={contractor.loyalty} />
        </div>
        <Gauge
          title="Wounds"
          limitName="Maximum"
          current={contractor.wounds}
          limit={contractor.maxWounds}
        />
      </div>
    </div>
  );
}
