import { useState } from "react";
import { Children } from "./types";
import { DangerIcon } from "./Icons";
import { uuidv4 } from "Services/storageServices";

type ColorVariant = "light" | "dark" | "bright";

const variantColors: Record<ColorVariant, string> = {
  dark: "companion-card-dark",
  light: "companion-card",
  bright: "companion-card-plain",
};

interface Props extends Children {
  variant: ColorVariant;
  small?: boolean;
  className?: string;
}

export function Block({ children, variant, small, className }: Props) {
  const size = small ? "p-3" : "p-4";
  return <div className={`${size} ${variantColors[variant]} ${className ?? ""}`}>{children}</div>;
}

export function Tag({ children, variant }: Props) {
  const colors = variant === "dark"
    ? "bg-mother-5 text-white border-mother-5"
    : variant === "light"
    ? "bg-mother-2 text-mother-6 border-mother-3"
    : "bg-white text-mother-6 border-mother-3";
  return <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold normal-case tracking-normal ${colors}`}>{children}</span>;
}

interface TitleProps extends Children {
  variant?: "dark" | "light";
}

export function Title({ children, variant }: TitleProps) {
  const color = (variant ?? "dark") === "dark" ? "text-mother-6" : "text-white";
  return <div className={`companion-section-title ${color}`}>{children}</div>;
}

export function Divider() {
  return <div className="my-3 h-px w-full bg-mother-3" />;
}

export function DividerOr() {
  return (
    <div className="flex items-center justify-center gap-3 py-1 text-xs font-medium text-mother-4">
      <div className="h-px flex-1 bg-mother-3" />
      <span>or</span>
      <div className="h-px flex-1 bg-mother-3" />
    </div>
  );
}

interface ButtonStyle {
  disabled?: boolean;
  rounded?: boolean;
  dark?: boolean;
  light?: boolean;
  noBorder?: boolean;
}

interface ButtonProps extends Children, ButtonStyle {
  onClick(): void;
  submit?: boolean;
  className?: string;
}

export function Button({ children, onClick, submit = false, className, ...buttonStyle }: ButtonProps) {
  const classes = `${getButtonClasses(buttonStyle)} ${className ?? ""}`;
  return (
    <button
      type={submit ? "submit" : "button"}
      disabled={buttonStyle.disabled}
      onClick={onClick}
      className={classes}
    >
      {children}
    </button>
  );
}

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps {
  value: string;
  onChange(value: string): void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  label?: string;
  className?: string;
}

export function SelectField({
  value,
  onChange,
  options,
  placeholder,
  disabled,
  label,
  className,
}: SelectFieldProps) {
  return (
    <label className={`flex flex-col gap-1 min-w-0 ${className ?? ""}`}>
      {label && <span className="text-xs font-semibold normal-case tracking-normal text-mother-4">{label}</span>}
      <select
        className="select-field"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

interface ProgressProps {
  current: number;
  max: number;
}

function getButtonColorClasses({
  disabled,
  dark,
  light,
  noBorder,
}: ButtonStyle) {
  let colors = dark
    ? "bg-mother-5 border-mother-5 text-mother-1 hover:bg-mother-6"
    : "bg-mother-2 border-mother-3 text-mother-6 hover:bg-mother-3";

  colors = light
    ? "bg-mother-1 text-mother-6 border-mother-3 hover:bg-mother-2"
    : colors;
  colors = disabled ? "bg-mother-2 border-mother-3 text-mother-4" : colors;

  const cursor = disabled
    ? "cursor-not-allowed opacity-60"
    : "cursor-pointer active:scale-[0.98]";
  const border = noBorder ? "border-0" : "border";
  const classes = `${border} ${colors} ${cursor}`;
  return classes;
}

function getButtonClasses(buttonStyle: ButtonStyle) {
  const corners = buttonStyle.rounded ? "px-4 rounded-full" : "px-3 rounded-xl";

  return `inline-flex min-h-9 items-center justify-center gap-2 px-3 py-2 text-[13px] font-semibold normal-case tracking-normal transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-mother-4 ${getButtonColorClasses(buttonStyle)} ${corners}`;
}

export function Progress({ current, max }: ProgressProps) {
  const radius = 14;
  const circumference = radius * 2 * Math.PI;
  const percent = current / max;
  const offset = 16;
  return (
    <div className="inline-flex items-center justify-center">
      <svg className="w-8 h-8">
        <circle
          className="text-mother-3"
          strokeWidth="4"
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={offset}
          cy={offset}
        />
        <circle
          className="text-mother-5 -rotate-90 origin-center"
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - percent * circumference}
          strokeLinecap="round"
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={offset}
          cy={offset}
        />
      </svg>
      <span className="absolute">{current}</span>
    </div>
  );
}


export function Progress2({ current, max }: ProgressProps) {
  const radius = 14;
  const circumference = radius * 2 * Math.PI;
  const percent = current / max;
  const offset = 16;
  return (
    <div className="inline-flex items-center justify-center">
      <svg className="w-8 h-8">
        <circle
          className="text-mother-3"
          strokeWidth="4"
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={offset}
          cy={offset}
        />
        <circle
          className="text-mother-5 -rotate-90 origin-center"
          strokeWidth="4"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - percent * circumference}
          strokeLinecap="round"
          stroke="currentColor"
          fill="transparent"
          r={radius}
          cx={offset}
          cy={offset}
        />
      </svg>
    </div>
  );
}

interface ConfirmationButtonProps extends ButtonStyle {
  onConfirm(): void;
  label: string;
  confirmLabel: string;
}

export function ConfirmationButton({
  onConfirm,
  label,
  confirmLabel,
  ...buttonStyle
}: ConfirmationButtonProps) {
  const [confirmationNeeded, setConfirmationNeeded] = useState(false);
  return (
    <Button
      onClick={() => {
        if (confirmationNeeded) {
          onConfirm();
          setConfirmationNeeded(false);
        } else {
          setConfirmationNeeded(true);
        }
      }}
      {...buttonStyle}
    >
      {confirmationNeeded ? (
        <span>
          <DangerIcon />
          {confirmLabel}
        </span>
      ) : (
        <span>{label}</span>
      )}
    </Button>
  );
}

interface FileImportProps extends ButtonStyle {
  onLoad(body: string): void;
  label: string;
}

export function FileImport({ onLoad, label, ...buttonStyle }: FileImportProps) {
  const [fileInputKey, setFileInputKey] = useState(uuidv4());

  return (
    <>
      <label className={getButtonClasses(buttonStyle)} htmlFor={fileInputKey}>
        {label}
      </label>
      <input
        type="file"
        accept=".json,application/json"
        className="opacity-0 absolute -z-10"
        id={fileInputKey}
        key={fileInputKey}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = function (readerevent) {
            const fileContent = readerevent.target?.result;
            if (typeof fileContent === "string") onLoad(fileContent);
            setFileInputKey(uuidv4());
          };
          reader.onerror = function () {
            window.alert("Could not read the selected file.");
            setFileInputKey(uuidv4());
          };
          reader.readAsText(file);
        }}
      />
    </>
  );
}

interface RoundButtonProps extends Children, ButtonStyle {
  onClick(): void;
  ariaLabel?: string;
}

export function RoundButton({
  onClick,
  children,
  ariaLabel,
  ...buttonStyle
}: RoundButtonProps) {
  const colors = getButtonColorClasses(buttonStyle);
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors active:scale-[0.97] ${colors}`}
      onClick={onClick}
    >
      <span className="inline-block w-5 h-5 my-auto mx-auto">{children}</span>
    </button>
  );
}
