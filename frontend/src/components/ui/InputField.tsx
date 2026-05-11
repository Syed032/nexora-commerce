import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

type CommonProps = {
  label: string;
  hint?: string;
  error?: string;
  multiline?: boolean;
};

type Props = CommonProps &
  (
    | InputHTMLAttributes<HTMLInputElement>
    | TextareaHTMLAttributes<HTMLTextAreaElement>
  );

export default function InputField({
  label,
  hint,
  error,
  multiline = false,
  className = "",
  ...rest
}: Props) {
  const sharedClassName = `w-full rounded-xl border border-[#fed7aa] bg-white px-4 py-3 text-sm text-[#111827] outline-none transition focus:border-[#f97316] focus:ring-4 focus:ring-[#fdba74]/25 ${className}`;

  return (
    <label className="grid gap-2 text-sm font-medium text-[#111827]">
      <span>{label}</span>
      {multiline ? (
        <textarea {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)} className={sharedClassName} />
      ) : (
        <input {...(rest as InputHTMLAttributes<HTMLInputElement>)} className={sharedClassName} />
      )}
      {error ? (
        <span className="text-xs font-medium text-[#dc2626]">{error}</span>
      ) : hint ? (
        <span className="text-xs text-[#6b7280]">{hint}</span>
      ) : null}
    </label>
  );
}
