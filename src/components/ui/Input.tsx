import { forwardRef, useId, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  helperText?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, helperText, error, id, className = '', ...rest },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const descId = error || helperText ? `${inputId}-desc` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={[
          'w-full min-h-11 px-3.5 py-2.5 text-sm rounded-lg',
          'bg-surface text-ink placeholder:text-muted',
          'border transition-colors duration-150',
          error
            ? 'border-danger focus:border-danger'
            : 'border-hairline-strong hover:border-muted focus:border-cobalt',
          'disabled:opacity-60 disabled:cursor-not-allowed',
          className,
        ].join(' ')}
        {...rest}
      />
      {error ? (
        <p id={descId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : helperText ? (
        <p id={descId} className="text-xs text-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  helperText?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, helperText, error, id, className = '', ...rest },
  ref
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const descId = error || helperText ? `${textareaId}-desc` : undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={textareaId} className="text-sm font-medium text-ink">
        {label}
      </label>
      <textarea
        ref={ref}
        id={textareaId}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={descId}
        className={[
          'w-full min-h-24 px-3.5 py-2.5 text-sm rounded-lg resize-y',
          'bg-surface text-ink placeholder:text-muted',
          'border transition-colors duration-150',
          error
            ? 'border-danger focus:border-danger'
            : 'border-hairline-strong hover:border-muted focus:border-cobalt',
          'disabled:opacity-60 disabled:cursor-not-allowed',
          className,
        ].join(' ')}
        {...rest}
      />
      {error ? (
        <p id={descId} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : helperText ? (
        <p id={descId} className="text-xs text-muted">
          {helperText}
        </p>
      ) : null}
    </div>
  );
});
