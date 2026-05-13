export function formatOrderStatusLabel(status: string) {
  return status.replace(/([a-z])([A-Z])/g, "$1 $2");
}

export function getStatusToneClasses(tone: string) {
  switch (tone) {
    case "success":
      return "bg-emerald-50 text-emerald-700";
    case "danger":
      return "bg-rose-50 text-rose-700";
    case "info":
      return "bg-sky-50 text-sky-700";
    case "warning":
      return "bg-amber-50 text-amber-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}
