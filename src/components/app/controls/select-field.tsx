"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type SelectOption = {
  value: string;
  label: string;
  /** Tailwind classes for a small colour dot before the label (e.g. a rubric colour). */
  dotClassName?: string;
  description?: string;
};

type Props = {
  options: SelectOption[];
  /** Form field name: a hidden input carries the value into form submissions. */
  name?: string;
  id?: string;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
};

// A custom dropdown (no native <select>). Empty string means "none" and shows the placeholder.
export function SelectField({ options, name, id, value, defaultValue, onValueChange, placeholder = "Choose…", className, disabled, ...rest }: Props) {
  const items = options.map((o) => ({ value: o.value, label: o.label }));
  return (
    <Select
      name={name}
      items={items}
      value={value}
      defaultValue={defaultValue}
      disabled={disabled}
      onValueChange={(v) => onValueChange?.((v as string | null) ?? "")}
    >
      <SelectTrigger
        id={id}
        aria-label={rest["aria-label"]}
        className={cn("h-10 w-full cursor-pointer bg-card px-3 hover:border-foreground/25 data-[size=default]:h-10", className)}
      >
        <SelectValue placeholder={placeholder}>
          {(selected: string | null) => {
            const option = options.find((o) => o.value === selected);
            if (!option) return <span className="text-muted-foreground">{placeholder}</span>;
            return (
              <span className="flex min-w-0 items-center gap-2">
                {option.dotClassName ? <span className={cn("size-2.5 shrink-0 rounded-full", option.dotClassName)} /> : null}
                <span className="truncate">{option.label}</span>
              </span>
            );
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} className="min-w-48 p-1">
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value} className="cursor-pointer py-2 pl-2">
            <span className="flex min-w-0 items-start gap-2">
              {o.dotClassName ? <span className={cn("mt-1 size-2.5 shrink-0 rounded-full", o.dotClassName)} /> : null}
              <span className="flex min-w-0 flex-col">
                <span>{o.label}</span>
                {o.description ? <span className="text-xs whitespace-normal text-muted-foreground">{o.description}</span> : null}
              </span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
