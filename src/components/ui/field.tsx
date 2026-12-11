import { useId } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { FIELD, FIELD_ERROR, FIELD_HINT, FIELD_HINT_OK, FIELD_INPUT, FIELD_INPUT_INVALID, FIELD_LABEL, FIELD_OPTIONAL } from './field_styles';

export interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> {
  label: string;
  optional?: boolean;
  hint?: ReactNode;
  success?: ReactNode;
  error?: ReactNode;
}

export const Field = ({ label, optional = false, hint, success, error, id, ...inputProps }: FieldProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const messageId = `${inputId}_message`;
  const hasMessage = Boolean(error || success || hint);

  return (
    <div className={FIELD}>
      <label htmlFor={inputId} className={FIELD_LABEL}>
        {label}
        {optional ? <span className={FIELD_OPTIONAL}>(optional)</span> : null}
      </label>
      <input
        id={inputId}
        className={`${FIELD_INPUT} ${error ? FIELD_INPUT_INVALID : ''}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={hasMessage ? messageId : undefined}
        {...inputProps}
      />
      {hasMessage ? (
        <p id={messageId} className={error ? FIELD_ERROR : success ? FIELD_HINT_OK : FIELD_HINT} role={error ? 'alert' : undefined}>
          {error ?? success ?? hint}
        </p>
      ) : null}
    </div>
  );
};
