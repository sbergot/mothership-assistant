import { Contractor } from "Rules/types";
import { Rating, Gauge } from "UI/Molecules";

interface Props {
  contractor: Contractor;
  onTitleClick(): void;
}

export function ContractorShort({ contractor, onTitleClick }: Props) {
  return (
    <div className="flex min-w-0 flex-col gap-2 overflow-hidden rounded-lg bg-mother-2">
      <div
        className="cursor-pointer truncate rounded-md bg-mother-6 px-2 py-2 text-center text-xs font-bold text-mother-1 hover:bg-mother-5"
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
