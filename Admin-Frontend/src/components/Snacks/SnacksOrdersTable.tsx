import React, { useEffect, useState } from "react";
import axios from "axios";
import { backend_url } from "@/config";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Download } from "lucide-react";

interface SnackItem {
  name: string;
  price: number;
  qty: number;
  lineTotal: number;
}

interface Seat {
  seat: number;
  row: number;
}

interface SnackOrder {
  _id: string;
  userName: string;
  userEmail: string;
  userPhone: string;
  bookingId: string;
  movieName: string;
  showdate: string;
  showTime: string;
  paymentStatus: string;
  collectorType?: string;
  totalAmount: number;
  items: SnackItem[];
  userdetails: {
    seatNumbers: Seat[];
  };
  BankDetailSendBy?: string; // Add this field
}

interface Collector {
  _id: string;
  name: string;
  description: string;
}

const SnacksOrdersTable: React.FC = () => {
  const [orders, setOrders] = useState<SnackOrder[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<SnackOrder[]>([]);
  const [collectors, setCollectors] = useState<Collector[]>([]);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const [paymentStatus, setPaymentStatus] = useState("All");
  const [paymentMethod, setPaymentMethod] = useState("All");
  const [collectorFilter, setCollectorFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [movieFilter, setMovieFilter] = useState("All");
  const [bankSenderFilter, setBankSenderFilter] = useState("All"); // NEW FILTER

  // Get unique bank senders from orders
  const bankSenderOptions = React.useMemo(() => {
    const senders = orders
      .map(o => o.BankDetailSendBy)
      .filter(Boolean)
      .filter(sender => sender !== "unpaid");
    
    return ["All", ...Array.from(new Set(senders))];
  }, [orders]);

  const movieOptions = React.useMemo(() => {
    const movies = orders
      .map(o => o.movieName)
      .filter(Boolean);

    return ["All", ...Array.from(new Set(movies))];
  }, [orders]);


  // Fetch snack orders
  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await axios.get(`${backend_url}/snacksorder/all`);
        const fetchedOrders = res.data.orders || [];
        console.log(fetchedOrders)
        setOrders(fetchedOrders);
        setFilteredOrders(fetchedOrders);
      } catch (err) {
        console.error("Error fetching snack orders:", err);
      }
    };
    fetchOrders();
  }, []);

  // Fetch collectors
  useEffect(() => {
    const fetchCollectors = async () => {
      try {
        const res = await axios.get(`${backend_url}/collectors/getcollectors`);
        setCollectors(res.data.collectors || []);
      } catch (err) {
        console.error("Error fetching collectors:", err);
      }
    };
    fetchCollectors();
  }, []);

  // Format date
  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const d = new Date(dateString);
    return d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Format time in 24-hour format
  const formatTime = (t: string) => {
    if (!t) return "";
    const [hour, minute] = t.split(":").map(Number);
    return `${hour.toString().padStart(2, "0")}:${minute
      .toString()
      .padStart(2, "0")}`;
  };


  const handleMarkSnackPaid = async (bookingId) => {
    const confirmPayment = window.confirm(
      "Are you sure you want to mark this snack order as PAID?"
    );

    if (!confirmPayment) {
      // User clicked "No"
      return;
    }

    try {
      await axios.put(`${backend_url}/snacksorder/updatepayment/${bookingId}`, {
        collectorType:"Online",
        collectorId: "Admin",
      });

      alert("✅ Snack order marked as PAID successfully!");
      // Optionally: re-fetch updated orders
      window.location.reload();
    } catch (error) {
      console.error("❌ Error updating snack payment:", error);
      alert("❌ Failed to update payment status. Please try again.");
    }
  };

  // Filtering logic - UPDATED with bankSenderFilter
useEffect(() => {
  let filtered = [...orders];

  if (paymentStatus !== "All") {
    filtered = filtered.filter(
      (o) => o.paymentStatus?.toLowerCase() === paymentStatus.toLowerCase()
    );
  }

  if (paymentMethod !== "All") {
    filtered = filtered.filter((o) => {
      const collector = o.collectorType?.toLowerCase() || "";
      return paymentMethod === "online"
        ? collector === "online"
        : collector !== "online";
    });
  }

  if (collectorFilter !== "All") {
    filtered = filtered.filter(
      (o) => o.collectorType === collectorFilter
    );
  }

  // MOVIE FILTER
  if (movieFilter !== "All") {
    filtered = filtered.filter(
      (o) => o.movieName === movieFilter
    );
  }

  // NEW: BANK SENDER FILTER
  if (bankSenderFilter !== "All") {
    filtered = filtered.filter((o) => {
      const sender = o.BankDetailSendBy || 'unpaid';
      return bankSenderFilter === 'unpaid' 
        ? sender === 'unpaid'
        : sender === bankSenderFilter;
    });
  }

  if (searchQuery.trim() !== "") {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(
      (o) =>
        o.bookingId?.toLowerCase().includes(q) ||
        o.userName?.toLowerCase().includes(q) ||
        o.userEmail?.toLowerCase().includes(q) ||
        o.userPhone?.toLowerCase().includes(q) ||
        o.movieName?.toLowerCase().includes(q)
    );
  }

  setFilteredOrders(filtered);
}, [
  searchQuery,
  paymentStatus,
  paymentMethod,
  collectorFilter,
  movieFilter,
  bankSenderFilter, // Added
  orders,
]);


  // ✅ Download filtered table data as Excel
const handleDownloadExcel = () => {
  try {
    if (filteredOrders.length === 0) {
      alert("No data to export!");
      return;
    }

    // 🧩 Flatten data for export
    const dataForExport = filteredOrders.map((o) => ({
      "Booking ID": o.bookingId,
      "Name": o.userName,
      "Email": o.userEmail,
      "Phone": o.userPhone,
      "Movie": o.movieName,
      "Show Date": formatDate(o.showdate),
      "Show Time": formatTime(o.showTime),
      "Seats": o.userdetails?.seatNumbers
        ?.map((s) => `R${s.row}-S${s.seat}`)
        .join(", "),
      "Snacks": o.items
        ?.map((i) => `${i.name} × ${i.qty} (SEK ${i.lineTotal})`)
        .join(", "),
      "Collector": o.collectorType || "—",
      "Account Details": o.BankDetailSendBy || "unpaid",
      "Payment Status": o.paymentStatus.toUpperCase(),
      "Total Amount (SEK)": o.totalAmount,
    }));

    // 🧾 Create worksheet and workbook
    const worksheet = XLSX.utils.json_to_sheet(dataForExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Snack Orders");

    // 🗂️ Create buffer and download
    const excelBuffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    // 💾 Trigger download with timestamped filename
    saveAs(blob, `SnackOrders_${new Date().toLocaleDateString("en-GB").replace(/\//g, "-")}.xlsx`);

  } catch (error) {
    console.error("❌ Error generating Excel:", error);
    alert("Failed to download Excel. Try again.");
  }
};

// ✅ Stats based on filtered orders (so cards match filters)
const stats = React.useMemo(() => {
  const totalOrders = filteredOrders.length;

  const paidOrders = filteredOrders.filter(
    (o) => o.paymentStatus?.toLowerCase() === "paid"
  );

  const pendingOrders = filteredOrders.filter(
    (o) => o.paymentStatus?.toLowerCase() !== "paid"
  );

  const paidAmount = paidOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const pendingAmount = pendingOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
  const totalAmount = filteredOrders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const onlineAmount = filteredOrders
    .filter((o) => o.collectorType?.toLowerCase() === "online")
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const otherAmount = totalAmount - onlineAmount;

  return {
    totalOrders,
    paidAmount,
    pendingAmount,
    totalAmount,
    onlineAmount,
    otherAmount,
  };
}, [filteredOrders]);



  return (
    <div className="p-6 bg-gray-50">
      <div className="flex justify-between items-center mb-4">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">
        🍿 All Snack Orders
      </h2>
       <button
                      onClick={handleDownloadExcel}
                      className="flex items-center gap-2 px-3 py-2 text-sm bg-green-600 hover:bg-green-700 text-white rounded-lg transition"
                    >
                      <Download size={16} />
                      Download Excel
                    </button>
</div>
     <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
  {/* Search */}
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-1">
      Search Booking
      <span className="text-gray-500 font-normal">
        {" "} ( ID / Name / E-Mail )
      </span>
    </label>
    <input
      type="text"
      placeholder="Enter booking ID or name..."
      value={searchQuery}
      onChange={(e) => setSearchQuery(e.target.value)}
      className="w-full h-[42px] border rounded-lg px-3 focus:ring-2 focus:ring-primary outline-none"
    />
  </div>

  {/* Movie Filter */}
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-1">
      Movie
    </label>
    <select
      value={movieFilter}
      onChange={(e) => setMovieFilter(e.target.value)}
      className="w-full h-[42px] border rounded-lg px-3 bg-white"
    >
      {movieOptions.map((m) => (
        <option key={m} value={m}>
          {m}
        </option>
      ))}
    </select>
  </div>

  {/* Payment Status */}
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-1">
      Payment Status
    </label>
    <select
      value={paymentStatus}
      onChange={(e) => setPaymentStatus(e.target.value)}
      className="w-full h-[42px] border rounded-lg px-3 bg-white"
    >
      <option value="All">All</option>
      <option value="pending">Pending</option>
      <option value="paid">Paid</option>
    </select>
  </div>

  {/* Collector */}
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-1">
      Collector
    </label>
    <select
      value={collectorFilter}
      onChange={(e) => setCollectorFilter(e.target.value)}
      className="w-full h-[42px] border rounded-lg px-3 bg-white"
    >
      <option value="All">All</option>
      <option value="Online">Online</option>
      <option value="videoSpeed">videoSpeed</option>
      {collectors.map((c) => (
        <option key={c._id} value={c.name}>
          {c.name}
        </option>
      ))}
    </select>
  </div>

  {/* NEW: Account Details (Bank Sender) Filter */}
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-1">
      Account Details
    </label>
    <select
      value={bankSenderFilter}
      onChange={(e) => setBankSenderFilter(e.target.value)}
      className="w-full h-[42px] border rounded-lg px-3 bg-white"
    >
      <option value="All">All</option>
      <option value="unpaid">Unpaid</option>
      <option value="Keerthi">Keerthi</option>
      <option value="Rangan">Rangan</option>
      <option value="Peter">Peter</option>
      <option value="Kathisen">Kathisen</option>
      {/* Additional dynamic options from data */}
      {bankSenderOptions
        .filter(opt => opt !== "All" && opt !== "unpaid" && 
          !["Keerthi", "Rangan", "Peter", "Kathisen"].includes(opt))
        .map((sender) => (
          <option key={sender} value={sender}>
            {sender}
          </option>
        ))}
    </select>
  </div>
</div>


      {/* ✅ Summary Stat Boxes */}
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
  <div className="rounded-xl bg-white p-4 shadow-sm border">
    <p className="text-xs font-semibold text-gray-500">Total Orders</p>
    <p className="text-2xl font-extrabold text-gray-900">
      {stats.totalOrders}
    </p>
  </div>

  <div className="rounded-xl bg-green-50 p-4 shadow-sm border border-green-100">
    <p className="text-xs font-semibold text-green-700">Paid Amount</p>
    <p className="text-2xl font-extrabold text-green-800">
      SEK {stats.paidAmount}
    </p>
  </div>

  <div className="rounded-xl bg-orange-50 p-4 shadow-sm border border-orange-100">
    <p className="text-xs font-semibold text-orange-700">Pending Amount</p>
    <p className="text-2xl font-extrabold text-orange-800">
      SEK {stats.pendingAmount}
    </p>
  </div>

  <div className="rounded-xl bg-blue-50 p-4 shadow-sm border border-blue-100">
    <p className="text-xs font-semibold text-blue-700">Total Amount</p>
    <p className="text-2xl font-extrabold text-blue-800">
      SEK {stats.totalAmount}
    </p>
  </div>

  <div className="rounded-xl bg-purple-50 p-4 shadow-sm border border-purple-100">
    <p className="text-xs font-semibold text-purple-700">Online Collected</p>
    <p className="text-xl font-extrabold text-purple-800">
      SEK {stats.onlineAmount}
    </p>
    <p className="text-[11px] text-purple-600 mt-1">
      Others: SEK {stats.otherAmount}
    </p>
  </div>
  
  
</div>


      {/* Desktop Table */}
      <div className="overflow-x-auto hidden lg:block">
        <Table>
          <TableHeader>
            <TableRow className="bg-gray-100 text-[13px] font-semibold text-gray-700">
              <TableHead className="w-[100px] whitespace-nowrap">
                Booking ID
              </TableHead>
              <TableHead className="w-[160px] whitespace-nowrap">
                Name & Email
              </TableHead>
              <TableHead className="w-[100px] whitespace-nowrap">Phone</TableHead>
              <TableHead className="w-[180px] whitespace-nowrap">
                Movie & Show
              </TableHead>
              <TableHead className="w-[100px] whitespace-nowrap">Seats</TableHead>
              <TableHead className="min-w-[250px]">Snacks</TableHead>
              <TableHead className="w-[100px] whitespace-nowrap">Collector</TableHead>
              <TableHead className="w-[100px] text-right whitespace-nowrap">
                Amount
              </TableHead>
               <TableHead className="w-[120px] text-center whitespace-nowrap">
                 Account Details
              </TableHead>
             
              <TableHead className="w-[100px] text-center whitespace-nowrap">
                Status
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredOrders.map((o) => (
              <TableRow key={o._id} className="hover:bg-gray-50 transition">
                <TableCell>{o.bookingId}</TableCell>

                {/* Name + Email */}
                <TableCell>
                  <div className="hidden lg:flex flex-col leading-tight">
                    <span className="font-medium text-gray-900">{o.userName}</span>
                    <span className="text-xs text-gray-500">{o.userEmail}</span>
                  </div>
                  <div className="lg:hidden">{o.userName}</div>
                </TableCell>

                {/* Phone */}
                <TableCell>{o.userPhone}</TableCell>

                {/* Movie + Show */}
                <TableCell>
                  <div className="hidden lg:flex flex-col leading-tight">
                    <span className="font-medium text-gray-900">{o.movieName}</span>
                    <span className="text-xs text-gray-500">
                      {formatDate(o.showdate)} • {formatTime(o.showTime)}
                    </span>
                  </div>
                  <div className="lg:hidden">
                    {o.movieName}
                    <br />
                    <span className="text-xs text-gray-500">{formatDate(o.showdate)}</span>
                  </div>
                </TableCell>

                {/* Seats */}
                <TableCell className="min-w-[150px]">
                  {o.userdetails?.seatNumbers?.length ? (
                    <div className="grid grid-cols-2 gap-1">
                      {o.userdetails.seatNumbers.map((s, i) => (
                        <span
                          key={i}
                          className="text-xs bg-gray-100 text-gray-700 px-2 py-[2px] rounded-md text-center"
                        >
                          R{s.row}-S{s.seat}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "—"
                  )}
                </TableCell>

                {/* Snacks */}
                <TableCell className="max-w-[350px]">
                  {o.items?.length ? (
                    <div className="flex flex-col space-y-1">
                      {o.items.map((i, idx) => (
                        <div
                          key={idx}
                          className="text-xs bg-gray-50 px-2 py-1 rounded-md border border-gray-100"
                        >
                          <span className="font-medium text-gray-800">{i.name}</span> ×{" "}
                          {i.qty}{" "}
                          <span className="text-gray-500">— SEK {i.lineTotal}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span className="text-gray-400 text-xs">No snacks</span>
                  )}
                </TableCell>

                {/* Collector */}
                <TableCell>{o.collectorType || "—"}</TableCell>

                {/* Amount */}
                <TableCell className="text-right font-semibold text-blue-700">
                  SEK {o.totalAmount}
                </TableCell>

                {/* Account Details */}
                <TableCell className="text-center">
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    (o.BankDetailSendBy || 'unpaid') === 'unpaid' 
                      ? 'bg-gray-100 text-gray-700' 
                      : 'bg-green-100 text-green-800'
                  }`}>
                    {o.BankDetailSendBy || 'unpaid'}
                  </span>
                </TableCell>

                {/* Status */}
                <TableCell className="text-center">
                  {o.paymentStatus.toLowerCase() === "paid" ? (
                    <span className="px-3 py-1 rounded bg-green-500 text-white text-xs font-medium">
                      Paid
                    </span>
                  ) : (
                    <button
                      // onClick={() => handleMarkSnackPaid(o.bookingId)}
                      className="px-3 py-1 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium transition"
                    >
                      pending
                    </button>
                  )}
                </TableCell>

              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile / Tablet Table */}
      <div className="lg:hidden space-y-4">
        {filteredOrders.map((o, i) => {
          const isOpen = openIndex === i;
          return (
            <div
              key={o._id}
              className="border rounded-lg bg-white p-4 shadow-sm"
            >
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-semibold">{o.bookingId}</p>
                  <p className="text-sm text-gray-600">{o.userName}</p>
                </div>
                <button
                  onClick={() => setOpenIndex(isOpen ? null : i)}
                  className="text-blue-600 text-sm font-medium"
                >
                  {isOpen ? "Hide" : "Details"}
                </button>
              </div>

              {isOpen && (
                <div className="mt-3 text-sm space-y-1">
                  <p><strong>Email:</strong> {o.userEmail}</p>
                  <p><strong>Phone:</strong> {o.userPhone}</p>
                  <p><strong>Movie:</strong> {o.movieName}</p>
                  <p>
                    <strong>Show:</strong> {formatDate(o.showdate)} at{" "}
                    {formatTime(o.showTime)}
                  </p>
                  <p>
                    <strong>Seats:</strong>{" "}
                    {o.userdetails?.seatNumbers?.length
                      ? o.userdetails.seatNumbers
                        .map((s) => `R${s.row}-S${s.seat}`)
                        .join(", ")
                      : "—"}
                  </p>
                  <p><strong>Collector:</strong> {o.collectorType || "—"}</p>
                  <p>
                    <strong>Account Details:</strong>{" "}
                    <span className={`px-2 py-1 rounded text-xs ${
                      (o.BankDetailSendBy || 'unpaid') === 'unpaid' 
                        ? 'bg-gray-100 text-gray-700' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {o.BankDetailSendBy || 'unpaid'}
                    </span>
                  </p>
                  <div className="border-t pt-2">
                    <strong>Snacks:</strong>
                    {o.items.map((i, idx) => (
                      <p key={idx}>
                        {i.name} × {i.qty} — SEK {i.lineTotal}
                      </p>
                    ))}
                  </div>
                  <p className="font-semibold text-blue-700 mt-2 text-right">
                    Total: SEK {o.totalAmount}
                  </p>
                  <p className="mt-1">
                    <strong>Status:</strong>{" "}
                    <span
                      className={`px-3 py-1 rounded text-white ${o.paymentStatus.toLowerCase() === "paid"
                        ? "bg-green-500"
                        : "bg-orange-500"
                        }`}
                    >
                      {o.paymentStatus}
                    </span>
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SnacksOrdersTable;