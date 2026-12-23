import { ReadCharacter } from "CharacterSheet/types";
import { allSkillLevelDefinitionDict, allSkillsDict } from "Rules/Data/skills";
import { SkillDefinition } from "Rules/types";
import { Children, ClassName } from "./types";
import {
  ButtonIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  DiceIcon,
  EditIcon,
  EyeIcon,
  EyeSlashIcon,
  TrashIcon,
} from "./Icons";
import { useState } from "react";
import { Title } from "./Atoms";

interface RatingProps {
  title: string;
  value: number;
  onUpdate?(value: number): void;
  onRoll?: React.MouseEventHandler<HTMLButtonElement>;
}

export function Rating({ value, title, onUpdate, onRoll }: RatingProps) {
  return (
    <div className="sheet-rating flex flex-col items-center">
      <div className="sheet-rating-value bg-white circle flex items-center justify-center rounded-full border-2 border-mother-3 text-2xl font-bold shadow-sm">
        <input
          type="number"
          className="w-10 bg-transparent text-center text-xl font-bold outline-none"
          value={value}
          disabled={!onUpdate}
          onChange={
            onUpdate ? (e) => onUpdate(parseInt(e.target.value)) : undefined
          }
        />
      </div>
      <div className="sheet-rating-label mt-2 text-center text-xs font-semibold normal-case tracking-normal text-mother-5">
        {title}
        {onRoll && (
          <ButtonIcon onClick={onRoll}>
            <DiceIcon />
          </ButtonIcon>
        )}
      </div>
    </div>
  );
}

interface SelectableRatingProps {
  title: string;
  value: number;
  selected: boolean;
  onClick(): void;
}

export function SelectableRating({
  value,
  title,
  selected,
  onClick,
}: SelectableRatingProps) {
  const color = selected ? "bg-mother-2" : "bg-white";
  return (
    <div className="flex flex-col items-center" onClick={onClick}>
      <div
        className={`${color} hover:bg-mother-2 circle flex cursor-pointer items-center justify-center rounded-full border-2 border-mother-3 text-xl font-bold shadow-sm`}
      >
        {value}
      </div>
      <div className="mt-2 text-center text-xs font-semibold normal-case tracking-normal text-mother-5">{title}</div>
    </div>
  );
}

interface GaugeProps {
  current: number;
  onChange?(n: number): void;
  limit: number;
  title: string;
  limitName: string;
  onChangeLimit?(n: number): void;
}

export function Gauge({
  current,
  onChange,
  limit,
  title,
  limitName,
  onChangeLimit,
}: GaugeProps) {
  return (
    <GaugeBase
      title={title}
      valueLeft={current}
      titleLeft="Current"
      onChangeLeft={onChange}
      valueRight={limit}
      titleRight={limitName}
      onChangeRight={onChangeLimit}
    />
  );
}

interface GaugeBaseProps {
  title: string;
  valueLeft: number;
  titleLeft: string;
  onChangeLeft?(n: number): void;
  valueRight: number;
  titleRight: string;
  onChangeRight?(n: number): void;
}

export function GaugeBase({
  title,
  valueLeft,
  titleLeft,
  onChangeLeft,
  valueRight,
  titleRight,
  onChangeRight,
}: GaugeBaseProps) {
  return (
    <div className="sheet-gauge flex flex-col items-center">
      <div className="sheet-gauge-title mb-2 text-center text-xs font-semibold normal-case tracking-normal text-mother-5">{title}</div>
      <div className="sheet-gauge-values flex items-center rounded-full border border-mother-3 bg-white text-xl font-bold shadow-sm">
        <input
          type="number"
          disabled={onChangeLeft === undefined}
          className="ml-3 mr-1 w-10 bg-transparent text-center text-xl font-bold outline-none"
          value={valueLeft}
          onChange={(e) => onChangeLeft?.(parseInt(e.target.value))}
        />
        <div className="mx-2 h-7 w-0.5 bg-mother-6 diagonalRising" />
        <input
          type="number"
          disabled={onChangeRight === undefined}
          className="ml-2 mr-3 w-10 bg-transparent text-center text-xl font-bold outline-none"
          value={valueRight}
          onChange={(e) => onChangeRight?.(parseInt(e.target.value))}
        />
      </div>
      <div className="sheet-gauge-captions flex gap-4 text-[10px] font-medium normal-case tracking-normal text-mother-4">
        <div>{titleLeft}</div>
        <div>{titleRight}</div>
      </div>
    </div>
  );
}

interface SkillProps {
  skill: SkillDefinition;
  selected?: boolean;
  onClick?(): void;
}

export function Skill({ skill, selected, onClick }: SkillProps) {
  const levelDefinition = allSkillLevelDefinitionDict[skill.level];
  const cursor = !!onClick ? "cursor-pointer" : "cursor-default";
  const leftPart = selected ? "✓" : `+${levelDefinition.bonus}`;
  return (
    <span
      onClick={onClick ?? (() => {})}
      className={`sheet-skill-chip inline-flex items-center rounded-full border border-mother-3 bg-mother-2 text-xs font-semibold normal-case tracking-normal text-mother-6 ${cursor}`}
    >
      <span className="inline-flex min-w-10 items-center justify-center rounded-full bg-mother-5 px-2 py-1 text-white text-[11px]">
        {leftPart}
      </span>
      <span className="px-3 py-1">{skill.name}</span>
    </span>
  );
}

export function SkillInTraining({
  character,
  onClick,
}: ReadCharacter & { onClick?(): void }) {
  const definition = allSkillsDict[character.skillInProgress!];
  const cursor = !!onClick ? "cursor-pointer" : "cursor-default";
  return (
    <span
      onClick={onClick ?? (() => {})}
      className={`sheet-skill-chip inline-flex items-center rounded-full border border-mother-3 bg-mother-2 text-xs font-semibold normal-case tracking-normal text-mother-6 ${cursor}`}
    >
      <span className="inline-flex items-center rounded-full bg-mother-5 px-2 py-1 text-white text-[11px]">
        {character.skillTrainingYearsRemaining}Y:
        {character.skillTrainingMonthsRemaining}M
      </span>
      <span className="px-3 py-1">{definition.name}</span>
    </span>
  );
}

interface BlockWithTitleProps extends Children, ClassName {
  title: React.ReactNode;
  light?: boolean;
}

export function BlockWithTitle({
  light,
  title,
  children,
  className
}: BlockWithTitleProps) {
  const colors = light ? "bg-mother-2" : "bg-white";
  return (
    <div className={`companion-subcard ${colors} flex flex-col gap-2 ${className}`}>
      <div className="border-b border-mother-3 pb-2 text-sm font-bold normal-case tracking-normal text-mother-6">
        {title}
      </div>
      <div className="text-sm">
        <div className="flex flex-col gap-2">{children}</div>
      </div>
    </div>
  );
}

interface SelectableBlockWithTitleProps extends BlockWithTitleProps {
  selected: boolean;
  onClick(): void;
}

export function SelectableBlockWithTitle({
  title,
  selected,
  children,
  onClick,
}: SelectableBlockWithTitleProps) {
  const classes = selected ? "bg-mother-6" : "bg-mother-1";
  const header = (
    <div className="relative flex cursor-pointer items-center gap-2 pl-5" onClick={onClick}>
      <div
        className={`circle-small ${classes} absolute left-0 top-1/2 -translate-y-1/2 border-2 border-mother-1`}
      />
      {title}
    </div>
  );
  return <BlockWithTitle title={header}>{children}</BlockWithTitle>;
}

interface EntryHeaderProps {
  title: string;
  visible: boolean;
  onToggleVisibility(): void;
  onDelete(): void;
  setTitle(s: string): void;
}

export function EntryHeader({
  title,
  visible,
  onToggleVisibility,
  onDelete,
  setTitle,
}: EntryHeaderProps) {
  const [nameEditable, setNameEditable] = useState(false);
  return (
    <div className="flex min-w-0 items-center justify-between gap-2">
      {nameEditable ? (
        <input
          className="input min-w-0 flex-1 py-1 text-sm"
          aria-label="Edit entry name"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      ) : (
        <div className="min-w-0 flex-1 truncate whitespace-nowrap" title={title}>{title}</div>
      )}
      <div className="entry-card-actions flex shrink-0 items-center gap-1">
        <ButtonIcon ariaLabel={nameEditable ? "Finish editing name" : "Edit name"} onClick={() => setNameEditable((e) => !e)}>
          {nameEditable ? <CheckIcon /> : <EditIcon />}
        </ButtonIcon>
        <ButtonIcon ariaLabel={visible ? "Hide from players" : "Reveal to players"} onClick={onToggleVisibility}>
          {visible ? <EyeIcon /> : <EyeSlashIcon />}
        </ButtonIcon>
        <ButtonIcon ariaLabel="Delete entry" onClick={() => { if (window.confirm(`Delete "${title}"?`)) onDelete(); }}>
          <TrashIcon />
        </ButtonIcon>
      </div>
    </div>
  );
}

interface FoldableSectionProps extends Children {
  title: string;
}

export function FoldableSection({ title, children }: FoldableSectionProps) {
  const [opened, setOpened] = useState(true);
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <div className="flex min-h-9 items-center gap-2 text-left text-sm font-bold normal-case tracking-normal">
        <ButtonIcon
          onClick={() => setOpened((current) => !current)}
          aria-label={`${opened ? "Collapse" : "Expand"} ${title}`}
        >
          {opened ? <ChevronDownIcon /> : <ChevronRightIcon />}
        </ButtonIcon>
        <div className="min-w-0 flex-1 [&>.companion-section-title]:mb-0">
          <Title>{title}</Title>
        </div>
      </div>
      {opened && (
        <div className="min-w-0 px-1 text-sm">
          <div className="flex min-w-0 flex-col gap-2">{children}</div>
        </div>
      )}
    </section>
  );
}
