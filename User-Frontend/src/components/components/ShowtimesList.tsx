import { Calendar, Clock, MapPin } from "lucide-react";

// Public showtimes — visible without login (homepage cards + movie page).
export const CINEMA = {
  name: "ThumbaScreen",
  address: "Utbildningsvägen 2A, 147 40 Tumba",
};

type Show = { date: any; time: string; isCancelled?: boolean };

export const upcomingShows = (shows: Show[] = []) =>
  shows
    .filter((s) => !s.isCancelled && s.time)
    .map((s) => {
      const dateStr = typeof s.date === "string" ? s.date : s.date?.$date || "";
      const dt = new Date(dateStr);
      const [h, m] = s.time.split(":").map(Number);
      dt.setHours(h || 0, m || 0, 0, 0);
      return { dt, time: s.time };
    })
    .filter(({ dt }) => !isNaN(dt.getTime()) && dt.getTime() + 30 * 60 * 1000 >= Date.now())
    .sort((a, b) => a.dt.getTime() - b.dt.getTime());

interface Props {
  shows?: Show[];
  compact?: boolean;
  max?: number;
}

const ShowtimesList = ({ shows = [], compact = false, max }: Props) => {
  const list = upcomingShows(shows);
  if (list.length === 0) return null;
  const visible = max ? list.slice(0, max) : list;

  return (
    <div className={compact ? "mt-3 space-y-1.5" : "space-y-3"}>
      <div className={`flex items-center gap-1.5 text-gray-600 ${compact ? "text-xs" : "text-sm"}`}>
        <MapPin size={compact ? 12 : 16} className="text-[#0072ff] shrink-0" />
        <span className="line-clamp-1">
          {CINEMA.name}, {CINEMA.address}
        </span>
      </div>
      <ul className={compact ? "flex flex-wrap gap-1.5" : "grid grid-cols-1 sm:grid-cols-2 gap-2"}>
        {visible.map(({ dt, time }) => (
          <li
            key={dt.toISOString()}
            className={`flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 text-gray-800 ${
              compact ? "px-2 py-1 text-[11px]" : "px-3 py-2 text-sm"
            }`}
          >
            <Calendar size={compact ? 11 : 14} className="text-[#00c6a7] shrink-0" />
            <span className="font-semibold">
              {dt.toLocaleDateString("en-GB", { weekday: "short", day: "2-digit", month: "short" })}
            </span>
            <Clock size={compact ? 11 : 14} className="text-[#00c6a7] shrink-0 ml-1" />
            <span>{time}</span>
          </li>
        ))}
      </ul>
      {max && list.length > max && (
        <p className="text-[11px] text-gray-500">+{list.length - max} more showtimes</p>
      )}
    </div>
  );
};

export default ShowtimesList;
