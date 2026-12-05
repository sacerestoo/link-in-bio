import { bentoItemSchema } from "@foundly/domain/bento-item";
import { Field, FieldDescription } from "@foundly/ui/components/field";
import { Input } from "@foundly/ui/components/input";
import { Label } from "@foundly/ui/components/label";
import { Textarea } from "@foundly/ui/components/textarea";
import { useState, type ReactElement, type ReactNode } from "react";
import * as v from "valibot";

export const getBentoItemValidationError = (
  value: unknown,
): string | undefined => {
  const result = v.safeParse(bentoItemSchema, value);
  return result.success ? undefined : result.issues[0]?.message;
};

type BentoOptionFieldProps = Readonly<{
  id: string;
  label: string;
  description?: string;
  children: ReactNode;
}>;

export function BentoOptionField({
  id,
  label,
  description,
  children,
}: BentoOptionFieldProps): ReactElement {
  const descriptionId = `${id}-description`;

  return (
    <Field className="gap-1.5">
      <Label
        htmlFor={id}
        className="sr-only"
      >
        {label}
      </Label>
      {children}
      {description === undefined ? null : (
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      )}
    </Field>
  );
}

type BentoOptionTextFieldProps = Readonly<{
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  maxLength?: number;
  onValueChange: (value: string) => void;
}>;

export function BentoOptionTextField({
  id,
  label,
  value,
  placeholder,
  maxLength,
  onValueChange,
}: BentoOptionTextFieldProps): ReactElement {
  return (
    <BentoOptionField
      id={id}
      label={label}
    >
      <Input
        id={id}
        name={id}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => {
          onValueChange(event.currentTarget.value);
        }}
      />
    </BentoOptionField>
  );
}

type BentoOptionTextareaProps = Readonly<{
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  maxLength?: number;
  onValueChange: (value: string) => void;
}>;

export function BentoOptionTextarea({
  id,
  label,
  value,
  placeholder,
  maxLength,
  onValueChange,
}: BentoOptionTextareaProps): ReactElement {
  return (
    <BentoOptionField
      id={id}
      label={label}
    >
      <Textarea
        id={id}
        name={id}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(event) => {
          onValueChange(event.currentTarget.value);
        }}
      />
    </BentoOptionField>
  );
}

type BentoOptionSelectProps = Readonly<{
  id: string;
  label: string;
  value: string;
  options: readonly Readonly<{ value: string; label: string }>[];
  onValueChange: (value: string) => void;
}>;

export function BentoOptionSelect({
  id,
  label,
  value,
  options,
  onValueChange,
}: BentoOptionSelectProps): ReactElement {
  return (
    <BentoOptionField
      id={id}
      label={label}
    >
      <select
        id={id}
        name={id}
        value={value}
        className="h-9 w-full min-w-0 rounded-lg bg-background px-2.5 text-base shadow-default outline-none focus-visible:ring-2 focus-visible:ring-brand md:text-sm"
        onChange={(event) => {
          onValueChange(event.currentTarget.value);
        }}
      >
        {options.map((option) => (
          <option
            key={option.value}
            value={option.value}
          >
            {option.label}
          </option>
        ))}
      </select>
    </BentoOptionField>
  );
}

type BentoOptionDraftFieldProps = Readonly<{
  id: string;
  label: string;
  value: string | undefined;
  type?: "text" | "url";
  placeholder?: string;
  required?: boolean;
  description?: string;
  onCommit: (value?: string) => string | null;
}>;

export function BentoOptionDraftField({
  id,
  label,
  value,
  type = "text",
  placeholder,
  required = false,
  description,
  onCommit,
}: BentoOptionDraftFieldProps): ReactElement {
  const [draft, setDraft] = useState(value ?? "");
  const [error, setError] = useState<string>();

  return (
    <BentoOptionField
      id={id}
      label={label}
      description={description}
    >
      <Input
        id={id}
        name={id}
        type={type}
        value={draft}
        placeholder={placeholder}
        required={required}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={
          [
            description === undefined ? undefined : `${id}-description`,
            error === undefined ? undefined : `${id}-error`,
          ]
            .filter((entry) => entry !== undefined)
            .join(" ") || undefined
        }
        onChange={(event) => {
          setDraft(event.currentTarget.value);
          setError(undefined);
        }}
        onBlur={() => {
          const nextValue = draft === "" && !required ? undefined : draft;
          const nextError = onCommit(nextValue);
          setError(nextError ?? undefined);
        }}
      />
    </BentoOptionField>
  );
}

type BentoOptionNumberFieldProps = Readonly<{
  id: string;
  label: string;
  value: number | undefined;
  min: number;
  max: number;
  step?: number;
  required?: boolean;
  onCommit: (value?: number) => string | null;
}>;

export function BentoOptionNumberField({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  required = false,
  onCommit,
}: BentoOptionNumberFieldProps): ReactElement {
  const [draft, setDraft] = useState(value === undefined ? "" : String(value));
  const [error, setError] = useState<string>();

  return (
    <BentoOptionField
      id={id}
      label={label}
    >
      <Input
        id={id}
        name={id}
        type="number"
        inputMode="decimal"
        value={draft}
        min={min}
        max={max}
        step={step}
        required={required}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={error === undefined ? undefined : `${id}-error`}
        onChange={(event) => {
          setDraft(event.currentTarget.value);
          setError(undefined);
        }}
        onBlur={() => {
          if (draft === "" && !required) {
            const nextError = onCommit();
            setError(nextError ?? undefined);
            return;
          }
          const nextValue = Number(draft);
          if (!Number.isFinite(nextValue)) {
            setError(`Enter a number from ${min} to ${max}.`);
            return;
          }
          const nextError = onCommit(nextValue);
          setError(nextError ?? undefined);
        }}
      />
    </BentoOptionField>
  );
}
