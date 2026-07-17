export default function SurgePriceBadge({ multiplier }) {
  if (!multiplier || multiplier <= 1.0) return null;
  const percent = Math.round((multiplier - 1) * 100);

  return (
    <span className="inline-flex items-center rounded-full bg-amber-500 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
      🔥 +{percent}% surge
    </span>
  );
}
