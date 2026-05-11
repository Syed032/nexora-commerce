import type { ReactNode } from "react";
import SurfaceCard from "./SurfaceCard";

type StatCardProps = {
  label: string;
  value: string;
  note?: string;
  icon?: ReactNode;
  tone?: "orange" | "slate";
};

export default function StatCard({
  label,
  value,
  note,
  icon,
  tone = "orange"
}: StatCardProps) {
  return (
    <SurfaceCard className={`p-5 ${tone === "orange" ? "bg-[linear-gradient(180deg,#fffaf5_0%,#ffffff_100%)]" : ""}`}>
      <div className="grid gap-3">
        <div className="flex items-start justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#9a3412]">{label}</span>
          {icon ? <div className="text-[#f97316]">{icon}</div> : null}
        </div>
        <strong className="text-[1.9rem] leading-none tracking-[-0.04em] text-[#111827]">{value}</strong>
        {note ? <span className="text-sm text-[#6b7280]">{note}</span> : null}
      </div>
    </SurfaceCard>
  );
}
