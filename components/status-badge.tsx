type StatusBadgeProps = {
  label: string;
  tone?: "green" | "gray" | "red" | "amber";
};

const toneClasses = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  gray: "bg-zinc-50 text-zinc-600 ring-zinc-200",
  red: "bg-red-50 text-red-700 ring-red-200",
  amber: "bg-amber-50 text-amber-700 ring-amber-200",
};

export function StatusBadge({ label, tone = "gray" }: StatusBadgeProps) {
  const classes = toneClasses[tone];

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${classes}`}
    >
      {label}
    </span>
  );
}
