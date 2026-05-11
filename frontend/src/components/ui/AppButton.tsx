import type { ButtonHTMLAttributes, PropsWithChildren } from "react";

type AppButtonProps = PropsWithChildren<
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "ghost";
    wide?: boolean;
  }
>;

export default function AppButton({
  children,
  className = "",
  variant = "primary",
  wide = false,
  ...props
}: AppButtonProps) {
  const variantClass =
    variant === "secondary"
      ? "border border-[#fed7aa] bg-white text-[#c2410c] hover:bg-[#fff7ed]"
      : variant === "ghost"
        ? "border border-transparent bg-transparent text-[#c2410c] hover:bg-[#fff7ed]"
        : "bg-[#f97316] text-white shadow-[0_10px_24px_rgba(249,115,22,0.22)] hover:bg-[#ea580c]";

  return (
    <button
      className={`inline-flex h-11 items-center justify-center rounded-xl px-5 text-sm font-semibold transition ${variantClass} ${wide ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
