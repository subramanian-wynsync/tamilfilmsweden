// "use client";

// import { useEffect, useState } from "react";
// import axios from "axios";
// import Scanner from "./Scanner";
// import { backend_url } from "@/config";
// import SearchBooking from "./SearchBooking "; 

// interface CollectorStats {
//   movieName: string;
//   date: string;
//   totalAmount: number;
// }

// const CollectorDashboard = () => {
//   const [stats, setStats] = useState<CollectorStats[]>([]);
//   const [loading, setLoading] = useState(false);
//   const [totalSum, setTotalSum] = useState(0);
//   const [access, setAccess] = useState(
//     sessionStorage.getItem("access") || "denied"
//   );

//   const collectorId = sessionStorage.getItem("id");
//   const backendurl = backend_url;
//     const [activeTab, setActiveTab] = useState<"scanner" | "search">("scanner");

//   // Fetch collector stats only if access is allowed
//   useEffect(() => {
//     const fetchStats = async () => {
//       if (!collectorId || access !== "allowed") return;

//       setLoading(true);
//       try {
//         const res = await axios.get(
//           `${backendurl}/api/collector/${collectorId}`
//         );
//         setStats(res.data.data || []);

//         const sum = (res.data.data || []).reduce(
//           (acc: number, item: CollectorStats) => acc + item.totalAmount,
//           0
//         );
//         setTotalSum(sum);
//       } catch (err) {
//         console.error("Failed to fetch collector stats:", err);
//       } finally {
//         setLoading(false);
//       }
//     };

//     fetchStats();
//   }, [collectorId, access]);

//   // UI rendering
//   if (access === "denied") {
//     return (
//       <div className="flex flex-col items-center justify-center min-h-screen text-center p-8 bg-gray-100">
//         <h1 className="text-4xl font-bold text-gray-700 mb-4">
//           Verification Pending
//         </h1>
//         <p className="text-lg text-gray-600 max-w-md">
//           Your registration has been received and is currently under review.
//           Once verified by the admin, your access will be activated. Please
//           check back later.
//         </p>
//         <div className="mt-8 animate-pulse text-blue-500 text-xl">
//           ⏳ Waiting for approval...
//         </div>
//         <div className="mt-8 animate-pulse text-blue-500 text-xl">
//           Once your access is approved, Please login again to see your
//           dashboard.
//         </div>
//       </div>
//     );
//   }

//   return (
//     <>
//       <div className="p-6 max-w-5xl mx-auto">
//         <h1 className="text-3xl font-bold mb-6 text-center text-gray-800">
//           Collector Dashboard
//         </h1>

//         <div className="mt-6">
//           <Scanner />
//         </div>
//         {loading ? (
//           <p className="text-center text-blue-600">Loading stats...</p>
//         ) : (
//           <>
//             <table className="w-full border-collapse border shadow-md">
//               <thead className="bg-gray-100">
//                 <tr>
//                   <th className="border px-4 py-2">Movie</th>
//                   <th className="border px-4 py-2">Date</th>
//                   <th className="border px-4 py-2">Total Paid Amount (SEK)</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {stats.map((s, idx) => (
//                   <tr key={idx} className="even:bg-gray-50">
//                     <td className="border px-4 py-2">{s.movieName}</td>
//                     <td className="border px-4 py-2">
//                       {new Date(s.date).toLocaleDateString()}
//                     </td>
//                     <td className="border px-4 py-2">{s.totalAmount}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>

//             <div className="mt-4 text-right text-lg font-semibold text-green-700">
//               Total Earned: SEK {totalSum}
//             </div>
//           </>
//         )}
//       </div>
//     </>
//   );
// };

// export default CollectorDashboard;


"use client";

import { useEffect, useState } from "react";
import axios from "axios";
import Scanner from "./Scanner";
import SearchBooking from "./SearchBooking";
import { backend_url } from "@/config";
import { QrCode, Search, BarChart3, RefreshCw, Calendar, Film, DollarSign } from "lucide-react";

interface CollectorStats {
  movieName: string;
  date: string;
  totalAmount: number;
}

interface RecentTransaction {
  bookingId: string;
  movieName: string;
  date: string;
  totalAmount: number;
  paymentStatus: string;
  name: string;
}

const CollectorDashboard = () => {
  const [stats, setStats] = useState<CollectorStats[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalSum, setTotalSum] = useState(0);
  const [access, setAccess] = useState(
    sessionStorage.getItem("access") || "denied"
  );
  const [activeTab, setActiveTab] = useState<"scanner" | "search">("scanner");
  const [todayEarnings, setTodayEarnings] = useState(0);
  const [recentTransactions, setRecentTransactions] = useState<RecentTransaction[]>([]);
  const [collectorName, setCollectorName] = useState("");

  const collectorId = sessionStorage.getItem("id");
  const collectorType = sessionStorage.getItem("collectorType");
  const backendurl = backend_url;

  // Fetch collector dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!collectorId || access !== "allowed") return;

      setLoading(true);
      try {
        // Fetch collector stats
        const statsRes = await axios.get(
          `${backendurl}/api/collector/${collectorId}`
        );
        const statsData = statsRes.data.data || [];
        setStats(statsData);

        // Calculate totals
        const sum = statsData.reduce(
          (acc: number, item: CollectorStats) => acc + item.totalAmount,
          0
        );
        setTotalSum(sum);

        // Calculate today's earnings
        const today = new Date().toISOString().split('T')[0];
        const todaySum = statsData
          .filter((item: CollectorStats) => item.date.split('T')[0] === today)
          .reduce((acc: number, item: CollectorStats) => acc + item.totalAmount, 0);
        setTodayEarnings(todaySum);

        // Fetch collector name
        const collectorRes = await axios.get(
          `${backendurl}/api/collector/${collectorId}`
        );
        if (collectorRes.data.data?.name) {
          setCollectorName(collectorRes.data.data.name);
        }

        // Fetch recent transactions
        const recentRes = await axios.get(
          `${backendurl}/api/collector/${collectorId}`
        );
        setRecentTransactions(recentRes.data.data || []);

      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
      } finally {
        setLoading(false);
      }
    };

    if (access === "allowed") {
      fetchDashboardData();
    }
  }, [collectorId, access]);

  // Refresh stats
  const refreshStats = async () => {
    if (!collectorId) return;
    
    setLoading(true);
    try {
      const res = await axios.get(
        `${backendurl}/api/collector/${collectorId}`
      );
      const statsData = res.data.data || [];
      setStats(statsData);

      const sum = statsData.reduce(
        (acc: number, item: CollectorStats) => acc + item.totalAmount,
        0
      );
      setTotalSum(sum);

      const today = new Date().toISOString().split('T')[0];
      const todaySum = statsData
        .filter((item: CollectorStats) => item.date.split('T')[0] === today)
        .reduce((acc: number, item: CollectorStats) => acc + item.totalAmount, 0);
      setTodayEarnings(todaySum);

      toast.success("Stats refreshed successfully!");
    } catch (err) {
      console.error("Failed to refresh stats:", err);
      toast.error("Failed to refresh stats");
    } finally {
      setLoading(false);
    }
  };

  // UI rendering for denied access
  if (access === "denied") {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center p-8 bg-gray-50">
        <div className="max-w-md">
          <div className="mb-8">
            <div className="w-24 h-24 mx-auto mb-6 bg-yellow-100 rounded-full flex items-center justify-center">
              <RefreshCw className="w-12 h-12 text-yellow-600 animate-spin" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-4">
              Verification Pending
            </h1>
            <p className="text-lg text-gray-600 mb-6">
              Your registration is under review. Once verified by admin, your access will be activated.
            </p>
            <div className="space-y-4">
              <div className="flex items-center justify-center space-x-3 text-blue-600">
                <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="font-medium">⏳ Waiting for approval...</span>
              </div>
              <div className="text-gray-500 text-sm border-t border-gray-200 pt-4">
                <p>Once approved, please login again to access your dashboard.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row justify-between items-center py-6">
            <div className="mb-4 sm:mb-0">
              <h1 className="text-2xl font-bold text-gray-900">
                Collector Dashboard
              </h1>
              <div className="flex items-center gap-4 mt-2">
                {collectorName && (
                  <p className="text-gray-600">
                    Welcome, <span className="font-semibold text-blue-600">{collectorName}</span>
                  </p>
                )}
                {collectorType && (
                  <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                    {collectorType} Collector
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={refreshStats}
                disabled={loading}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {/* <div className="bg-white rounded-xl p-6 shadow border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <DollarSign className="w-6 h-6 text-blue-600" />
                </div>
              </div>
              <div className="ml-5">
                <p className="text-sm font-medium text-gray-500">Today's Earnings</p>
                <p className="text-2xl font-bold text-gray-900">SEK {todayEarnings.toLocaleString()}</p>
              </div>
            </div>
          </div> */}

          <div className="bg-white rounded-xl p-6 shadow border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 bg-green-100 rounded-lg">
                  <BarChart3 className="w-6 h-6 text-green-600" />
                </div>
              </div>
              <div className="ml-5">
                <p className="text-sm font-medium text-gray-500">Total Earnings</p>
                <p className="text-2xl font-bold text-gray-900">SEK {totalSum.toLocaleString()}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 shadow border border-gray-200">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Film className="w-6 h-6 text-purple-600" />
                </div>
              </div>
              <div className="ml-5">
                <p className="text-sm font-medium text-gray-500">Total Transactions</p>
                <p className="text-2xl font-bold text-gray-900">{stats.length}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Tabs */}
        <div className="bg-white rounded-xl shadow border border-gray-200 mb-8">
          {/* Tab Navigation */}
          <div className="border-b border-gray-200">
            <div className="flex">
              <button
                onClick={() => setActiveTab("scanner")}
                className={`flex-1 py-4 text-center font-medium flex items-center justify-center gap-2 ${
                  activeTab === "scanner"
                    ? "text-blue-600 border-b-2 border-blue-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <QrCode className="w-5 h-5" />
                QR Scanner
              </button>
              <button
                onClick={() => setActiveTab("search")}
                className={`flex-1 py-4 text-center font-medium flex items-center justify-center gap-2 ${
                  activeTab === "search"
                    ? "text-blue-600 border-b-2 border-blue-600"
                    : "text-gray-500 hover:text-gray-700"
                }`}
              >
                <Search className="w-5 h-5" />
                Manual Search
              </button>
            </div>
          </div>

          {/* Active Component */}
          <div className="p-4 md:p-6">
            {activeTab === "scanner" ? <Scanner /> : <SearchBooking />}
          </div>
        </div>

        {/* Statistics Table */}
        <div className="bg-white rounded-xl shadow border border-gray-200">
          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Transaction History</h2>
              <span className="text-sm text-gray-500">
                Total: {stats.length} transaction{stats.length !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : stats.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto mb-4 text-gray-300">
                <BarChart3 className="w-full h-full" />
              </div>
              <h3 className="text-lg font-medium text-gray-500 mb-2">No transactions yet</h3>
              <p className="text-gray-400">Start scanning tickets to see transactions here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Movie
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Amount (SEK)
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {stats.map((s, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className="flex-shrink-0 h-8 w-8 bg-blue-100 rounded flex items-center justify-center">
                            <Film className="h-4 w-4 text-blue-600" />
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{s.movieName}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {new Date(s.date).toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-semibold text-green-600">
                          SEK {s.totalAmount.toLocaleString()}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Total Summary */}
          {stats.length > 0 && (
            <div className="bg-gray-50 px-6 py-4 border-t border-gray-200">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="text-sm font-medium text-gray-700">Total Earnings</h3>
                  <p className="text-xs text-gray-500">All verified transactions</p>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-green-600">
                    SEK {totalSum.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-500">
                    Average: SEK {stats.length > 0 ? Math.round(totalSum / stats.length).toLocaleString() : 0}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CollectorDashboard;