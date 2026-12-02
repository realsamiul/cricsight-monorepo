export function SectionPage({
  eyebrow,
  title,
  blurb,
  items,
}: {
  eyebrow: string;
  title: string;
  blurb: string;
  items: string[];
}) {
  return (
    <main className="min-h-screen bg-background pb-32">
      <header className="bg-navy px-6 pb-10 pt-12 text-navy-foreground sm:px-10">
        <p className="caps text-[0.65rem] opacity-60">{eyebrow}</p>
        <h1 className="caps mt-3 text-3xl font-bold sm:text-4xl">{title}</h1>
        <p className="mt-3 max-w-xl text-sm opacity-70">{blurb}</p>
      </header>

      <section className="mx-auto mt-6 grid max-w-4xl gap-3 px-4 sm:grid-cols-2">
        {items.map((item) => (
          <article
            key={item}
            className="rounded-xl border border-border bg-card p-5 transition-transform duration-200 hover:-translate-y-0.5"
          >
            <h2 className="caps text-sm font-semibold text-card-foreground">{item}</h2>
            <p className="mt-2 text-xs text-muted-foreground">
              Data loads from the linked GCS silo once connected.
            </p>
          </article>
        ))}
      </section>
    </main>
  );
}
