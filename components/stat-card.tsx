type StatCardProps = {
  title: string;
  value: string;
  hint: string;
  accent?: "emerald" | "blue" | "amber";
};

const accentStyles = {
  emerald: "border-l-emerald-500",
  blue: "border-l-sky-500",
  amber: "border-l-amber-500",
};

export function StatCard({
  title,
  value,
  hint,
  accent = "emerald",
}: StatCardProps) {
  return (
    <div
      className={`card card-body border-l-4 ${accentStyles[accent]}`}
    >
      <p className="text-sm font-medium text-zinc-500">{title}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
        {value}
      </p>
      <p className="mt-2 text-xs text-zinc-500 sm:text-sm">{hint}</p>
    </div>
  );
}
