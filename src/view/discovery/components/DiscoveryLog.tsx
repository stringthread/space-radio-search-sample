import type { SignalSource } from "../../../domain/source/sources";

export function DiscoveryLog({ sources, total }: { sources: readonly SignalSource[]; total: number }) {
  if (sources.length === 0) return null;
  return <section className="discovery-log" aria-label="発見済みの発信源">
    <div className="section-label"><span>03</span> SIGNAL LOG <b>{sources.length} / {total}</b></div>
    <ol>{sources.map((source) => <li key={source.id}><strong>{source.name}</strong><span>{source.id} / {source.type} / {source.frequency} Hz</span><small>{source.description}</small></li>)}</ol>
  </section>;
}
