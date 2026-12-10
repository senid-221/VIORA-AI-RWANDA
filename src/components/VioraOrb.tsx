interface VioraOrbProps {
  compact?: boolean;
  size?: "md" | "lg";
}

export function VioraOrb({ compact = false, size = "md" }: VioraOrbProps) {
  const dimensions = size === "lg" ? "h-36 w-36" : "h-24 w-24";
  return (
    <div
      className={`flex flex-col items-center justify-center transition-transform duration-300 ${
        compact ? "scale-75 -my-2" : "py-2"
      }`}
      aria-hidden="true"
    >
      <div className={`viora-orb ${dimensions}`}>
        <div className="viora-orb__swirl" />
        <div className="viora-orb__swirl viora-orb__swirl--b" />
        <div className="viora-orb__core" />
        <div className="viora-orb__glass" />
      </div>
      <div className={`viora-orb__shadow ${size === "lg" ? "w-24" : "w-16"}`} />
    </div>
  );
}
