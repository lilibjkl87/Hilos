import { MEXICAN_STATES } from "@/data/mexican-states";
import { cn } from "@/lib/utils";

type StateSelectProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
  disabled?: boolean;
  className?: string;
  placeholder?: string;
};

export function StateSelect({
  id,
  value,
  onChange,
  required,
  disabled,
  className,
  placeholder = "Selecciona un estado",
}: StateSelectProps) {
  const legacy =
    value.trim().length > 0 &&
    !MEXICAN_STATES.includes(value as (typeof MEXICAN_STATES)[number]);

  return (
    <select
      id={id}
      required={required}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "flex h-10 w-full rounded-md border border-gray-200 bg-white px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-magenta/30 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
    >
      <option value="">{placeholder}</option>
      {legacy && (
        <option value={value}>{value} (registrado anteriormente)</option>
      )}
      {MEXICAN_STATES.map((state) => (
        <option key={state} value={state}>
          {state}
        </option>
      ))}
    </select>
  );
}
