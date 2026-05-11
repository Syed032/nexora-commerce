import type { HTMLAttributes, PropsWithChildren } from "react";

export default function SurfaceCard({
  children,
  className = "",
  ...props
}: PropsWithChildren<HTMLAttributes<HTMLDivElement>>) {
  return (
    <div
      className={`rounded-3xl border border-[#fed7aa] bg-white shadow-[0_18px_40px_rgba(249,115,22,0.08)] ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
