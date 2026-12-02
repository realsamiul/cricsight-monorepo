type Props = { name: string; src?: string | undefined; className?: string | undefined };

export function PlayerAvatar({ name, src, className = "h-9 w-9" }: Props) {
  const initials = name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  return (
    <span
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-secondary text-[0.65rem] font-semibold text-muted-foreground ring-1 ring-border ${className}`}
      aria-hidden="true"
    >
      {src ? (
        <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
      ) : (
        initials
      )}
    </span>
  );
}
