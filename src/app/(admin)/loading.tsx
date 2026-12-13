export default function AdminLoading() {
  return (
    <section className="section bg-dots" aria-busy="true">
      <div className="wrap space-y-6">
        <div className="h-8 w-64 animate-pulse rounded-[4px] bg-[#1b1b20]" />
        <div className="nl-kpi-grid">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="nl-kpi-card h-[68px] animate-pulse bg-[#141519]"
            />
          ))}
        </div>
        <div className="h-[520px] w-full animate-pulse rounded-[4px] border border-[rgba(239,239,239,0.12)] bg-[#111216]" />
      </div>
    </section>
  )
}
