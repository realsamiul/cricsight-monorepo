export function PageHeader({
  eyebrow,
  title,
  blurb,
  children,
}: {
  eyebrow: string;
  title: string;
  blurb?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="bg-navy px-6 pb-10 pt-12 text-navy-foreground sm:px-10">
      <div className="mx-auto max-w-5xl">
        <p className="caps text-[0.65rem] opacity-60">{eyebrow}</p>
        <h1 className="caps mt-3 text-3xl font-bold sm:text-4xl">{title}</h1>
        {blurb && <p className="mt-3 max-w-xl text-sm opacity-70">{blurb}</p>}
        {children}
      </div>
    </header>
  );
}
