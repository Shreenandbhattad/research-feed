export function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mac-card overflow-hidden" aria-label={title}>
      <div className="mac-tbar !mx-0">
        <h2 className="mac-title">{title}</h2>
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}
