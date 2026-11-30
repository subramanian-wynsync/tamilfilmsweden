import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Legend,
} from "recharts";
import { RefreshCw, Users, Eye, Activity, Globe2 } from "lucide-react";
import { backend_url } from "@/config";

type Row = { key: string; views: number; visitors: number };
type Series = { date?: string; period?: string; views: number; visitors: number };
interface Summary {
  totals: { views: number; visitors: number };
  liveVisitors: number;
  daily: Series[];
  weekly: Series[];
  monthly: Series[];
  pages: Row[];
  countries: Row[];
  regions: Row[];
  referrers: Row[];
  devices: Row[];
  recent: { createdAt: string; path: string; country: string; region: string; city: string; ipMasked: string; device: string; referrer: string }[];
  filterOptions: { countries: string[]; paths: string[] };
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const BLUE = "#2563eb";
const TEAL = "#0d9488";

const Stat = ({ icon: Icon, label, value, hint }: { icon: any; label: string; value: string | number; hint?: string }) => (
  <div className="rounded-xl border bg-white p-4">
    <div className="flex items-center gap-2 text-sm text-gray-500"><Icon className="h-4 w-4" />{label}</div>
    <p className="mt-1 text-3xl font-bold text-gray-900 tabular-nums">{value}</p>
    {hint && <p className="text-xs text-gray-400 mt-1">{hint}</p>}
  </div>
);

const TopTable = ({ title, rows, label }: { title: string; rows: Row[]; label: string }) => (
  <div className="rounded-xl border bg-white p-4">
    <h3 className="font-semibold text-gray-800 mb-3">{title}</h3>
    {rows.length === 0 ? (
      <p className="text-sm text-gray-400">No data yet</p>
    ) : (
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500 border-b">
            <th className="py-1.5 font-medium">{label}</th>
            <th className="py-1.5 font-medium text-right">Views</th>
            <th className="py-1.5 font-medium text-right">Visitors</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key || "—"} className="border-b last:border-0">
              <td className="py-1.5 pr-2 break-all">{r.key || "—"}</td>
              <td className="py-1.5 text-right tabular-nums">{r.views}</td>
              <td className="py-1.5 text-right tabular-nums">{r.visitors}</td>
            </tr>
          ))}
        </tbody>
      </table>
    )}
  </div>
);

const Analytics = () => {
  const today = new Date();
  const [from, setFrom] = useState(iso(new Date(today.getTime() - 29 * 86400000)));
  const [to, setTo] = useState(iso(today));
  const [country, setCountry] = useState("");
  const [path, setPath] = useState("");
  const [granularity, setGranularity] = useState<"daily" | "weekly" | "monthly">("daily");
  const [data, setData] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await axios.get(`${backend_url}/analytics/summary`, {
        params: { from, to, country: country || undefined, path: path || undefined },
      });
      setData(res.data.data);
    } catch {
      setError("Could not load visitor statistics.");
    } finally {
      setLoading(false);
    }
  }, [from, to, country, path]);

  useEffect(() => {
    load();
  }, [load]);

  // Live visitors refresh every 60 s
  useEffect(() => {
    const t = setInterval(load, 60000);
    return () => clearInterval(t);
  }, [load]);

  const series = useMemo(
    () => (data ? data[granularity].map((s) => ({ ...s, label: s.date || s.period })) : []),
    [data, granularity],
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Website Visitors</h1>
            <p className="text-sm text-gray-500">
              www.tamilfilm.se · counts visitors who accepted statistics cookies · updates automatically
            </p>
          </div>
          <div className="flex flex-wrap gap-2 items-end">
            <label className="text-xs text-gray-600">From
              <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className="block border rounded-lg px-2 py-1.5 text-sm bg-white" />
            </label>
            <label className="text-xs text-gray-600">To
              <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} className="block border rounded-lg px-2 py-1.5 text-sm bg-white" />
            </label>
            <label className="text-xs text-gray-600">Country
              <select value={country} onChange={(e) => setCountry(e.target.value)} className="block border rounded-lg px-2 py-1.5 text-sm bg-white min-w-[130px]">
                <option value="">All countries</option>
                {data?.filterOptions.countries.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </label>
            <label className="text-xs text-gray-600">Page
              <select value={path} onChange={(e) => setPath(e.target.value)} className="block border rounded-lg px-2 py-1.5 text-sm bg-white min-w-[150px] max-w-[220px]">
                <option value="">All pages</option>
                {data?.filterOptions.paths.map((p) => <option key={p} value={p}>{decodeURIComponent(p)}</option>)}
              </select>
            </label>
            <button onClick={load} className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-700">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </div>
        </div>

        {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{error}</div>}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Stat icon={Users} label="Unique visitors" value={data?.totals.visitors ?? "—"} />
          <Stat icon={Eye} label="Page views" value={data?.totals.views ?? "—"} />
          <Stat icon={Activity} label="Live now" value={data?.liveVisitors ?? "—"} hint="Visitors in the last 5 minutes" />
          <Stat icon={Globe2} label="Countries" value={data?.countries.length ?? "—"} />
        </div>

        <div className="rounded-xl border bg-white p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-gray-800">Visitors over time</h3>
            <div className="flex rounded-lg border overflow-hidden text-sm">
              {(["daily", "weekly", "monthly"] as const).map((g) => (
                <button key={g} onClick={() => setGranularity(g)}
                  className={`px-3 py-1.5 capitalize ${granularity === g ? "bg-gray-900 text-white" : "bg-white text-gray-600 hover:bg-gray-50"}`}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#6b7280" }} tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#6b7280" }} tickLine={false} axisLine={false} width={36} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="visitors" name="Unique visitors" stroke={BLUE} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="views" name="Page views" stroke={TEAL} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-4">
          <div className="rounded-xl border bg-white p-4">
            <h3 className="font-semibold text-gray-800 mb-3">Top countries</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={(data?.countries || []).slice(0, 10)} layout="vertical" margin={{ left: 16, right: 16 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef2f7" horizontal={false} />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="key" width={110} tick={{ fontSize: 12, fill: "#374151" }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="visitors" name="Visitors" fill={BLUE} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
          <TopTable title="Most popular pages" rows={data?.pages || []} label="Page" />
          <TopTable title="Regions & cities" rows={data?.regions || []} label="Country · Region · City" />
          <TopTable title="Where visitors came from" rows={data?.referrers || []} label="Referrer" />
        </div>

        <div className="rounded-xl border bg-white p-4 overflow-x-auto">
          <h3 className="font-semibold text-gray-800 mb-3">Latest visits</h3>
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="py-1.5 font-medium">Time</th>
                <th className="py-1.5 font-medium">Page</th>
                <th className="py-1.5 font-medium">Location</th>
                <th className="py-1.5 font-medium">IP (anonymised)</th>
                <th className="py-1.5 font-medium">Device</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recent || []).map((v, i) => (
                <tr key={i} className="border-b last:border-0">
                  <td className="py-1.5 whitespace-nowrap">{new Date(v.createdAt).toLocaleString("en-SE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="py-1.5 break-all">{decodeURIComponent(v.path)}</td>
                  <td className="py-1.5">{[v.city, v.region, v.country].filter(Boolean).join(", ")}</td>
                  <td className="py-1.5 font-mono text-xs">{v.ipMasked || "—"}</td>
                  <td className="py-1.5 capitalize">{v.device}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
