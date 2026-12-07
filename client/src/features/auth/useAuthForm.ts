import { useState } from "react";
import type { FieldErrors } from "../../lib/validation";

type Values = Record<string, string>;

export function useAuthForm<T extends Values>(
  initial: T,
  validate: (values: T) => FieldErrors<Extract<keyof T, string>>,
) {
  type Field = Extract<keyof T, string>;

  const [values, setValues] = useState<T>(initial);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverErrors, setServerErrors] = useState<Partial<Record<Field, string>>>({});

  const clientErrors = validate(values);

  const setValue = (field: Field, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setServerErrors((current) => ({ ...current, [field]: undefined }));
  };

  const touch = (field: Field) => setTouched((current) => ({ ...current, [field]: true }));

  const errorFor = (field: Field): string | undefined =>
    serverErrors[field] ?? (touched[field] || submitted ? clientErrors[field] : undefined);

  const validateAll = (): boolean => {
    setSubmitted(true);
    return Object.keys(clientErrors).length === 0;
  };

  const fieldProps = (field: Field) => ({
    name: field,
    value: values[field],
    error: errorFor(field),
    onChange: (value: string) => setValue(field, value),
    onBlur: () => touch(field),
  });

  return { values, setValue, errorFor, validateAll, setServerErrors, fieldProps };
}
