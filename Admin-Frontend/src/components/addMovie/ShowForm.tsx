// // "use client";
// // import React from "react";

// // export interface ShowPrices {
// //   adult: string;
// //   kids: string;
// // }

// // export interface CollectorPrice {
// //   collectorName: string;
// //   adult: string;
// //   kids: string;
// // }

// // export interface ShowType {
// //   date: string;
// //   time: string;
// //   prices: {
// //     online: ShowPrices;
// //     videoSpeed: ShowPrices;
// //   };
// //   collectors: CollectorPrice[];
// //   blockedSeats: number[];
// //   isNew?: boolean; // mark new shows
// // }

// // interface ShowFormProps {
// //   show: ShowType;
// //   index: number;
// //   onChange: (
// //     index: number,
// //     field: "date" | "time" | "prices" | "collectors" | "blockedSeats",
// //     subField?: "adult" | "kids" | "collectorName",
// //     collectorIndex?: number,
// //     value?: string | number[]
// //   ) => void;
// //   onAddCollector: (index: number) => void;
// //   onRemoveCollector: (showIndex: number, collectorIndex: number) => void;
// //   readOnly?: boolean; // lock old shows
// // }

// // export const ShowForm: React.FC<ShowFormProps> = ({
// //   show,
// //   index,
// //   onChange,
// //   onAddCollector,
// //   onRemoveCollector,
// //   readOnly = false,
// // }) => {
// //   const inputClass = `border text-black p-2 w-full rounded ${readOnly ? "bg-gray-200 cursor-not-allowed" : ""}`;

// //   return (
// //     <div className={`border p-3 rounded mb-3 space-y-2 ${readOnly ? "opacity-70" : ""}`}>
// //       {/* Date & Time */}
// //       <input
// //         type="date"
// //         value={show.date}
// //         onChange={e => onChange(index, "date", undefined, undefined, e.target.value)}
// //         className={inputClass}
// //         readOnly={readOnly}
// //         required
// //       />
// //       <input
// //         type="time"
// //         value={show.time}
// //         onChange={e => onChange(index, "time", undefined, undefined, e.target.value)}
// //         className={inputClass}
// //         readOnly={readOnly}
// //         required
// //       />

// //       {/* Prices */}
// //       <div className="grid grid-cols-2 gap-2">
// //         {(["online", "videoSpeed"] as const).map((method, idx) => (
// //           <div key={method} className="border p-2 rounded space-y-1">
// //             <p className="font-medium capitalize text-black">{method}</p>
// //             <input
// //               type="text"
// //               placeholder="Adult Price"
// //               value={show.prices[method].adult}
// //               onChange={e => onChange(index, "prices", "adult", idx, e.target.value)}
// //               className={inputClass}
// //               readOnly={readOnly}
// //               required
// //             />
// //             <input
// //               type="text"
// //               placeholder="extra Price"
// //               value={show.prices[method].kids}
// //               onChange={e => onChange(index, "prices", "kids", idx, e.target.value)}
// //               className={inputClass}
// //               readOnly={readOnly}
// //               required
// //             />
// //           </div>
// //         ))}
// //       </div>

// //       {/* Collectors */}
// //       <div className="mt-2">
// //         {show.collectors.map((collector, cIndex) => (
// //           <div key={cIndex} className="border p-2 rounded mb-2 space-y-1">
// //             <input
// //               type="text"
// //               placeholder="Collector Name"
// //               value={collector.collectorName}
// //               onChange={e => onChange(index, "collectors", "collectorName", cIndex, e.target.value)}
// //               className={inputClass}
// //               readOnly={readOnly}
// //               required
// //             />
// //             <input
// //               type="text"
// //               placeholder="Adult Price"
// //               value={collector.adult}
// //               onChange={e => onChange(index, "collectors", "adult", cIndex, e.target.value)}
// //               className={inputClass}
// //               readOnly={readOnly}
// //               required
// //             />
// //             <input
// //               type="text"
// //               placeholder="extra Price"
// //               value={collector.kids}
// //               onChange={e => onChange(index, "collectors", "kids", cIndex, e.target.value)}
// //               className={inputClass}
// //               readOnly={readOnly}
// //               required
// //             />
// //             {!readOnly && (
// //               <button
// //                 type="button"
// //                 className="bg-red-500 text-white px-2 py-1 rounded mt-1"
// //                 onClick={() => onRemoveCollector(index, cIndex)}
// //               >
// //                 Remove Collector
// //               </button>
// //             )}
// //           </div>
// //         ))}

// //         {!readOnly && (
// //           <button
// //             type="button"
// //             className="bg-gray-300 text-black px-2 py-1 rounded mt-1"
// //             onClick={() => onAddCollector(index)}
// //           >
// //             + Add Collector
// //           </button>
// //         )}
// //       </div>
// //     </div>
// //   );
// // };

// "use client";
// import React, { useEffect, useState } from "react";
// import axios from "axios";
// import { backend_url } from "@/config";

// export interface ShowPrices {
//   adult: string;
//   kids: string;
// }

// export interface CollectorPrice {
//   collectorName: string;
//   adult: string;
//   kids: string;
// }

// export interface ShowType {
//   date: string;
//   time: string;
//   prices: {
//     online: ShowPrices;
//     videoSpeed: ShowPrices;
//   };
//   collectors: CollectorPrice[];
//   blockedSeats: number[];
//   isNew?: boolean;
// }

// interface ShowFormProps {
//   show: ShowType;
//   index: number;
//   onChange: (
//     index: number,
//     field: "date" | "time" | "prices" | "collectors" | "blockedSeats",
//     subField?: "adult" | "kids" | "collectorName",
//     collectorIndex?: number,
//     value?: string | number[]
//   ) => void;
//   onAddCollector: (index: number) => void;
//   onRemoveCollector: (showIndex: number, collectorIndex: number) => void;
//   readOnly?: boolean;
// }

// export const ShowForm: React.FC<ShowFormProps> = ({
//   show,
//   index,
//   onChange,
//   onAddCollector,
//   onRemoveCollector,
//   readOnly = false,
// }) => {
//   // ✅ store collector list
//   const [availableCollectors, setAvailableCollectors] = useState<
//     { _id: string; name: string }[]
//   >([]);

//   const inputClass = `border text-black p-2 w-full rounded ${
//     readOnly ? "bg-gray-200 cursor-not-allowed" : ""
//   }`;

//   // ✅ Fetch collector names from backend
//   useEffect(() => {
//     const fetchCollectors = async () => {
//       try {
//         const res = await axios.get(`${backend_url}/collectors/getcollectors`);
//         if (res.data?.collectors) {
//           setAvailableCollectors(res.data.collectors);
//         }
//       } catch (err) {
//         console.warn("Failed to fetch collectors:", err);
//       }
//     };
//     fetchCollectors();
//   }, []);

//   return (
//     <div
//       className={`border p-3 rounded mb-3 space-y-2 ${
//         readOnly ? "opacity-70" : ""
//       }`}
//     >
//       {/* Date & Time */}
//       <input
//         type="date"
//         value={show.date}
//         onChange={(e) =>
//           onChange(index, "date", undefined, undefined, e.target.value)
//         }
//         className={inputClass}
//         readOnly={readOnly}
//         required
//       />
//       <input
//         type="time"
//         value={show.time}
//         onChange={(e) =>
//           onChange(index, "time", undefined, undefined, e.target.value)
//         }
//         className={inputClass}
//         readOnly={readOnly}
//         required
//       />

//       {/* Prices */}
//       <div className="grid grid-cols-2 gap-2">
//         {(["online", "videoSpeed"] as const).map((method, idx) => (
//           <div key={method} className="border p-2 rounded space-y-1">
//             <p className="font-medium capitalize text-black">{method}</p>
//             <input
//               type="text"
//               placeholder="Adult Price"
//               value={show.prices[method].adult}
//               onChange={(e) =>
//                 onChange(index, "prices", "adult", idx, e.target.value)
//               }
//               className={inputClass}
//               readOnly={readOnly}
//               required
//             />
//             <input
//               type="text"
//               placeholder="Extra Price"
//               value={show.prices[method].kids}
//               onChange={(e) =>
//                 onChange(index, "prices", "kids", idx, e.target.value)
//               }
//               className={inputClass}
//               readOnly={readOnly}
//               required
//             />
//           </div>
//         ))}
//       </div>

//       {/* Collectors */}
//       <div className="mt-2">
//         {show.collectors.map((collector, cIndex) => (
//           <div key={cIndex} className="border p-2 rounded mb-2 space-y-1">
//             {/* ✅ Dropdown for collector name */}
//             {readOnly ? (
//               <input
//                 type="text"
//                 value={collector.collectorName}
//                 className={inputClass}
//                 readOnly
//               />
//             ) : (
//               <select
//                 value={collector.collectorName}
//                 onChange={(e) =>
//                   onChange(
//                     index,
//                     "collectors",
//                     "collectorName",
//                     cIndex,
//                     e.target.value
//                   )
//                 }
//                 className={inputClass}
//               >
//                 <option value="">Select Collector</option>
//                 {availableCollectors.map((c) => (
//                   <option key={c._id} value={c.name}>
//                     {c.name}
//                   </option>
//                 ))}
//                 <option value="manual">Other (Enter Manually)</option>
//               </select>
//             )}

//             {/* ✅ Manual name input if "Other" selected */}
//             {collector.collectorName === "manual" && !readOnly && (
//               <input
//                 type="text"
//                 placeholder="Enter Collector Name"
//                 onChange={(e) =>
//                   onChange(
//                     index,
//                     "collectors",
//                     "collectorName",
//                     cIndex,
//                     e.target.value
//                   )
//                 }
//                 className={inputClass}
//               />
//             )}

//             {/* Prices */}
//             <input
//               type="text"
//               placeholder="Adult Price"
//               value={collector.adult}
//               onChange={(e) =>
//                 onChange(index, "collectors", "adult", cIndex, e.target.value)
//               }
//               className={inputClass}
//               readOnly={readOnly}
//               required
//             />
//             <input
//               type="text"
//               placeholder="Extra Price"
//               value={collector.kids}
//               onChange={(e) =>
//                 onChange(index, "collectors", "kids", cIndex, e.target.value)
//               }
//               className={inputClass}
//               readOnly={readOnly}
//               required
//             />

//             {!readOnly && (
//               <button
//                 type="button"
//                 className="bg-red-500 text-white px-2 py-1 rounded mt-1"
//                 onClick={() => onRemoveCollector(index, cIndex)}
//               >
//                 Remove Collector
//               </button>
//             )}
//           </div>
//         ))}

//         {!readOnly && (
//           <button
//             type="button"
//             className="bg-gray-300 text-black px-2 py-1 rounded mt-1"
//             onClick={() => onAddCollector(index)}
//           >
//             + Add Collector
//           </button>
//         )}
//       </div>
//     </div>
//   );
// };


"use client";
import React, { useEffect, useState } from "react";
import axios from "axios";
import { backend_url } from "@/config";

export interface ShowPrices {
  adult: string;
  kids: string;
}

export interface CollectorPrice {
  collectorName: string;
  adult: string;
  kids: string;
}

export interface ShowType {
  date: string;
  time: string;
  prices: {
    online: ShowPrices;
    videoSpeed: ShowPrices;
  };
  collectors: CollectorPrice[];
  blockedSeats: number[];
  isNew?: boolean;
}

interface ShowFormProps {
  show: ShowType;
  index: number;
  onChange: (
    index: number,
    field: "date" | "time" | "prices" | "collectors" | "blockedSeats",
    subField?: "adult" | "kids" | "collectorName",
    collectorIndex?: number,
    value?: string | number[]
  ) => void;
  onAddCollector: (index: number) => void;
  onRemoveCollector: (showIndex: number, collectorIndex: number) => void;
  readOnly?: boolean;
}

export const ShowForm: React.FC<ShowFormProps> = ({
  show,
  index,
  onChange,
  onAddCollector,
  onRemoveCollector,
  readOnly = false,
}) => {
  // ✅ store collector list
  const [availableCollectors, setAvailableCollectors] = useState<
    { _id: string; name: string }[]
  >([]);

  // ✅ Function to format ISO date to YYYY-MM-DD for input type="date"
  const formatDateForInput = (dateString: string) => {
    if (!dateString) return "";
    
    try {
      // If date is in ISO format like "2026-01-27T00:00:00.000Z"
      if (dateString.includes('T')) {
        // Extract just the YYYY-MM-DD part before the 'T'
        return dateString.split('T')[0];
      }
      
      // If date is already in YYYY-MM-DD format
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
        return dateString;
      }
      
      // Try to parse as Date object
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "";
      
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      
      return `${year}-${month}-${day}`;
    } catch (error) {
      console.error("Error formatting date:", error);
      return "";
    }
  };

  // ✅ Function to format time for input type="time"
  const formatTimeForInput = (timeString: string) => {
    if (!timeString) return "";
    
    try {
      // If time is already in HH:MM format, return as is
      if (/^\d{2}:\d{2}$/.test(timeString)) {
        return timeString;
      }
      
      // If time is in HH:MM:SS format, take just HH:MM
      if (/^\d{2}:\d{2}:\d{2}$/.test(timeString)) {
        return timeString.substring(0, 5);
      }
      
      // If time is in ISO format with timezone
      if (timeString.includes('T')) {
        const date = new Date(timeString);
        if (!isNaN(date.getTime())) {
          const hours = String(date.getHours()).padStart(2, '0');
          const minutes = String(date.getMinutes()).padStart(2, '0');
          return `${hours}:${minutes}`;
        }
      }
      
      // Try to parse time
      const [hours, minutes] = timeString.split(':');
      if (hours && minutes) {
        return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}`;
      }
      
      return "";
    } catch (error) {
      console.error("Error formatting time:", error);
      return "";
    }
  };

  const inputClass = `border text-black p-2 w-full rounded ${
    readOnly ? "bg-gray-200 cursor-not-allowed" : ""
  }`;

  // ✅ Fetch collector names from backend
  useEffect(() => {
    const fetchCollectors = async () => {
      try {
        const res = await axios.get(`${backend_url}/collectors/getcollectors`);
        if (res.data?.collectors) {
          setAvailableCollectors(res.data.collectors);
        }
      } catch (err) {
        console.warn("Failed to fetch collectors:", err);
      }
    };
    fetchCollectors();
  }, []);

  return (
    <div
      className={`border p-3 rounded mb-3 space-y-2 ${
        readOnly ? "opacity-70" : ""
      }`}
    >
      {/* Date Input */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Show Date *
        </label>
        <input
          type="date"
          value={formatDateForInput(show.date)}
          onChange={(e) =>
            onChange(index, "date", undefined, undefined, e.target.value)
          }
          className={inputClass}
          readOnly={readOnly}
          required
        />
      </div>

      {/* Time Input */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Show Time *
        </label>
        <input
          type="time"
          value={formatTimeForInput(show.time)}
          onChange={(e) =>
            onChange(index, "time", undefined, undefined, e.target.value)
          }
          className={inputClass}
          readOnly={readOnly}
          required
        />
      </div>

      {/* Prices */}
      <div className="grid grid-cols-2 gap-2">
        {(["online", "videoSpeed"] as const).map((method, idx) => (
          <div key={method} className="border p-2 rounded space-y-1">
            <p className="font-medium capitalize text-black">{method}</p>
            <input
              type="text"
              placeholder="Adult Price"
              value={show.prices[method].adult}
              onChange={(e) =>
                onChange(index, "prices", "adult", idx, e.target.value)
              }
              className={inputClass}
              readOnly={readOnly}
              required
            />
            <input
              type="text"
              placeholder="Extra Price"
              value={show.prices[method].kids}
              onChange={(e) =>
                onChange(index, "prices", "kids", idx, e.target.value)
              }
              className={inputClass}
              readOnly={readOnly}
              required
            />
          </div>
        ))}
      </div>

      {/* Collectors */}
      <div className="mt-2">
        {show.collectors.map((collector, cIndex) => (
          <div key={cIndex} className="border p-2 rounded mb-2 space-y-1">
            {/* ✅ Dropdown for collector name */}
            {readOnly ? (
              <input
                type="text"
                value={collector.collectorName}
                className={inputClass}
                readOnly
              />
            ) : (
              <select
                value={collector.collectorName}
                onChange={(e) =>
                  onChange(
                    index,
                    "collectors",
                    "collectorName",
                    cIndex,
                    e.target.value
                  )
                }
                className={inputClass}
              >
                <option value="">Select Collector</option>
                {availableCollectors.map((c) => (
                  <option key={c._id} value={c.name}>
                    {c.name}
                  </option>
                ))}
                <option value="manual">Other (Enter Manually)</option>
              </select>
            )}

            {/* ✅ Manual name input if "Other" selected */}
            {collector.collectorName === "manual" && !readOnly && (
              <input
                type="text"
                placeholder="Enter Collector Name"
                onChange={(e) =>
                  onChange(
                    index,
                    "collectors",
                    "collectorName",
                    cIndex,
                    e.target.value
                  )
                }
                className={inputClass}
              />
            )}

            {/* Prices */}
            <input
              type="text"
              placeholder="Adult Price"
              value={collector.adult}
              onChange={(e) =>
                onChange(index, "collectors", "adult", cIndex, e.target.value)
              }
              className={inputClass}
              readOnly={readOnly}
              required
            />
            <input
              type="text"
              placeholder="Extra Price"
              value={collector.kids}
              onChange={(e) =>
                onChange(index, "collectors", "kids", cIndex, e.target.value)
              }
              className={inputClass}
              readOnly={readOnly}
              required
            />

            {!readOnly && (
              <button
                type="button"
                className="bg-red-500 text-white px-2 py-1 rounded mt-1"
                onClick={() => onRemoveCollector(index, cIndex)}
              >
                Remove Collector
              </button>
            )}
          </div>
        ))}

        {!readOnly && (
          <button
            type="button"
            className="bg-gray-300 text-black px-2 py-1 rounded mt-1"
            onClick={() => onAddCollector(index)}
          >
            + Add Collector
          </button>
        )}
      </div>
    </div>
  );
};