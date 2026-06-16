interface Props {
  title: string;
  value: string;
}

export default function MetricCard({ title, value }: Props) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
      <p className="text-sm text-zinc-400">{title}</p>
      <h2 className="mt-2 text-3xl font-bold text-white">{value}</h2>
    </div>
  );
}
