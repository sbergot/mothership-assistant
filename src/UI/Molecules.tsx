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
  onRoll?: React.MouseEventHandler<HTMLSpanElement>;
}

export function Rating({ value, title, onUpdate, onRoll }: RatingProps) {
  return (
    <div className="flex flex-col items-center">
      <div className="bg-mother-1 circle flex items-center justify-center border-[3px] border-mother-6 text-2xl font-bold">
        <input
          type="number"
          className="w-10 bg-mother-1 text-center text-xl font-bold outline-none"
          value={value}
          disabled={!onUpdate}
          onChange={
            onUpdate ? (e) => onUpdate(parseInt(e.target.value)) : undefined
          }
        />
      </div>
      <div className="mt-1 text-center text-[10px] font-bold uppercase tracking-wide">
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
  const color = selected ? "bg-mother-3" : "bg-mother-1";
  return (
    <div className="flex flex-col items-center" onClick={onClick}>
      <div
        className={`${color} hover:bg-mother-3 circle flex cursor-pointer items-center justify-center border-[3px] border-mother-6 text-xl font-bold`}
      >
        {value}
      </div>
      <div className="mt-1 text-center text-[10px] font-bold uppercase tracking-wide">{title}</div>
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
    <div className="flex flex-col items-center">
      <div className="mb-1 text-center text-[10px] font-bold uppercase tracking-[0.12em]">{title}</div>
      <div className="flex items-center rounded-full border-2 border-mother-6 bg-mother-1 text-xl font-bold">
        <input
          type="number"
          disabled={onChangeLeft === undefined}
          className="ml-3 mr-1 w-10 bg-mother-1 text-center text-xl font-bold outline-none"
          value={valueLeft}
          onChange={(e) => onChangeLeft?.(parseInt(e.target.value))}
        />
        <div className="mx-2 h-7 w-0.5 bg-mother-6 diagonalRising" />
        <input
          type="number"
          disabled={onChangeRight === undefined}
          className="ml-2 mr-3 w-10 bg-mother-1 text-center text-xl font-bold outline-none"
          value={valueRight}
          onChange={(e) => onChangeRight?.(parseInt(e.target.value))}
        />
      </div>
      <div className="flex gap-4 text-[9px] font-bold uppercase tracking-wide text-mother-4">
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
      className={`rounded-full border-2 border-mother-6 bg-mother-6 text-[11px] font-bold uppercase tracking-wide text-mother-1 ${cursor}`}
    >
      <span className="inline-block px-1 rounded-md bg-mother-1 text-mother-5 w-10 text-center">
        {leftPart}
      </span>
      <span className="px-2">{skill.name}</span>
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
      className={`rounded-full border-2 border-mother-6 bg-mother-6 text-[11px] font-bold uppercase tracking-wide text-mother-1 ${cursor}`}
    >
      <span className="inline-block px-1 rounded-md bg-mother-1 text-mother-5">
        {character.skillTrainingYearsRemaining}Y:
        {character.skillTrainingMonthsRemaining}M
      </span>
      <span className="px-2">{definition.name}</span>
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
  const colors = light
    ? "bg-mother-2 text-mother-6"
    : "bg-mother-4 text-mother-1";
  return (
    <div className={`rounded-xl ${colors} flex flex-col gap-2 pb-2 ${className}`}>
      <div className="relative rounded-md bg-mother-6 px-2 py-1 text-center text-[11px] font-bold uppercase tracking-[0.1em] text-mother-1">
        {title}
      </div>
      <div className="px-2 text-xs">
        <div className="flex flex-col gap-1">{children}</div>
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
    <div className="cursor-pointer" onClick={onClick}>
      <div
        className={`circle-small ${classes} absolute left-0.5 top-0.5 border-2 border-mother-1`}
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
    <div className="flex justify-between">
      {nameEditable ? (
        <input
          className="text-mother-5 text-sm mb-1 w-full"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      ) : (
        <div className="truncate whitespace-nowrap">{title}</div>
      )}
      <div className="flex">
        <ButtonIcon light onClick={() => setNameEditable((e) => !e)}>
          {nameEditable ? <CheckIcon /> : <EditIcon />}
        </ButtonIcon>
        <ButtonIcon light onClick={onToggleVisibility}>
          {visible ? <EyeIcon /> : <EyeSlashIcon />}
        </ButtonIcon>
        <ButtonIcon light onClick={onDelete}>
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
    <div className="flex flex-col gap-2">
      <div className="relative text-center text-xs font-bold uppercase tracking-wide">
        <div className="absolute left-2 top-0">
          <ButtonIcon onClick={() => setOpened((o) => !o)}>
            {opened ? <ChevronDownIcon /> : <ChevronRightIcon />}
          </ButtonIcon>
        </div>
        <Title>{title}</Title>
      </div>
      {opened && (
        <div className="px-2 text-xs">
          <div className="flex flex-col gap-1">{children}</div>
        </div>
      )}
    </div>
  );
}
