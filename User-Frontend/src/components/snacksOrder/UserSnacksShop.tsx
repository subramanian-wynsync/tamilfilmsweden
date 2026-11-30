import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { backend_url } from "@/config";
import { log } from "console";

interface Booking {
  name: string;
  email: string;
  phone: string;
  movieName: string;
  date: string;
  timing: string;
  seatNumbers: Array<{ seat: string }>;
  movieId: string;
}

export default function UserSnacksShop() {
  const { bookingid } = useParams();
  const navigate = useNavigate();

  const primary = "#E54343";
  const ink = "#060606";

  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [snacksData, setSnacksData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [selectedSnack, setSelectedSnack] = useState<any | null>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);

  const backend = backend_url;

  const [isNearFooter, setIsNearFooter] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const trigger = document.getElementById("footer-trigger");
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      setIsNearFooter(rect.top < window.innerHeight);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  async function handleCheckout() {
    const cartList = buildCartList();
    const total = cartList.reduce((a, b) => a + b.lineTotal, 0);

    if (cartList.length === 0) {
      alert("🛒 Your cart is empty!");
      return;
    }

    const orderPayload = {
      userPhone: booking?.phone,
      Seats: booking?.seatNumbers,
      userName: booking?.name || "Guest",
      userEmail: booking?.email || "unknown@example.com",
      bookingId: bookingid || "unknown",
      movieName: booking?.movieName || "",
      showdate: booking?.date || "",
      showTime: booking?.timing || "",
      userdetails: booking,
      totalAmount: total,
      items: cartList.map((item) => ({
        snackId: item._id,
        name: item.name,
        price: item.price,
        qty: item.qty,
        lineTotal: item.lineTotal,
      })),
    };

    try {
      let hasOrder = false;

      // ✅ Check existing order safely
      try {
        const checkRes = await axios.get(
          `${backend}/snacksorder/get/${bookingid}`
        );
        console.log("Check response:", checkRes.data);
        hasOrder =
          checkRes.status === 200 &&
          checkRes.data.success === true &&
          Array.isArray(checkRes.data.orders) &&
          checkRes.data.orders.length > 0;
      } catch (error) {
        console.warn("No existing order (GET failed):", error.response?.status);
        hasOrder = false; // Treat any error as "no order"
      }

      let res;
      if (hasOrder) {
        console.log("🟡 Updating existing order...");
        res = await axios.put(
          `${backend}/snacksorder/update/${bookingid}`,
          orderPayload
        );
      } else {
        console.log("🆕 Creating new order...");
        res = await axios.post(
          `${backend}/snacksorder/placeorder`,
          orderPayload
        );
      }

      if (res.data.success) {
        alert(
          hasOrder
            ? "✅ Snack order updated successfully!"
            : "🎉 Snack order placed successfully!"
        );
        setCart({});
        navigate("/mybookings");
      } else {
        alert("❌ Failed to process snack order!");
      }
    } catch (err) {
      console.error("🚨 Checkout error:", err);
      alert("⚠ Something went wrong during checkout!");
    }
  }

  function handleOrderLater() {
    // Optional: clear cart if you want
    setCart({});

    // Navigate wherever you want
    navigate("/"); // ✅ change route if needed
  }

  // 🔹 Fetch Booking
  useEffect(() => {
    const fetchBooking = async () => {
      try {
        const res = await axios.get(
          `${backend}/dashboard/booking/${bookingid}`
        );
        if (res.data.success) {
          setBooking(res.data.data);
        }
      } catch (err) {
        console.error("Error fetching booking:", err);
      }
    };
    fetchBooking();
  }, [backend, bookingid]);

  // 🔹 Fetch Snacks
useEffect(() => {
  const fetchSnacks = async () => {
    try {
      const res = await axios.get(`${backend}/snacks/getsnackbymovie/${booking?.movieId}`);
      if (res.data.success) {
        setSnacksData(res.data.snacks);
      }
    } catch (err) {
      console.error("Error fetching snacks:", err);
    } finally {
      setLoading(false);
    }
  };

  if (booking?.movieId) {
    fetchSnacks();
  }
}, [backend, booking?.movieId]);


  // 🔹 Group snacks by category
  const groupedData = useMemo(() => {
    const grouped: Record<string, any[]> = {
      Vegetarian: [],
      "Non Vegetarian": [],
      Juice: [],
    };
    snacksData.forEach((snack) => {
      if (grouped[snack.category]) grouped[snack.category].push(snack);
    });
    return grouped;
  }, [snacksData]);

  // 🔹 Filter snacks by search query
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groupedData;
    const next: Record<string, any[]> = {};
    for (const [cat, items] of Object.entries(groupedData)) {
      next[cat] = items.filter((s) => s.name.toLowerCase().includes(q));
    }
    return next;
  }, [query, groupedData]);

  const allItems = useMemo(
    () => Object.values(groupedData).flat(),
    [groupedData]
  );

  // 🔹 Cart helpers
  function getQty(id: string) {
    return cart[id] || 0;
  }
  function addOne(id: string) {
    setCart((prev) => {
      const currentQty = prev[id] || 0;
      // If not yet added, start from 5
      const newQty = currentQty === 0 ? 5 : currentQty + 1;
      return { ...prev, [id]: newQty };
    });
  }

  function subOne(id: string) {
    setCart((prev) => {
      const currentQty = prev[id] || 0;
      // If going below 5, remove it (0)
      const newQty = currentQty - 1;
      return { ...prev, [id]: newQty < 5 ? 0 : newQty };
    });
  }

  function buildCartList() {
    return Object.entries(cart)
      .filter(([, q]) => q > 0)
      .map(([id, qty]) => {
        const item = allItems.find((i: any) => i._id === id);
        return { ...item, qty, lineTotal: (item?.price || 0) * qty };
      });
  }

  const cartList = buildCartList();
  const total = cartList.reduce((a, b) => a + b.lineTotal, 0);
  const count = cartList.reduce((a, b) => a + b.qty, 0);

  if (loading) return <p className="text-center mt-20">Loading snacks...</p>;
  // const [orderedsnack,setOrderedSnack]=useState([])
  // useEffect(() => {
  //     const fetchOrderSnacks = async () => {
  //       try {
  //         const res = await axios.get(`${backend}/snackorder/get/BKG-E6CC1A1B`);
  //         if (res.data.success) {
  //           console.log(res.data)
  //           setOrderedSnack(res.data.snacks);
  //         }
  //       } catch (err) {
  //         console.error("Error fetching snacks:", err);
  //       } finally {
  //         setLoading(false);
  //       }
  //     };
  //     fetchOrderSnacks();
  //   }, [backend]);

  return (
    <div className="min-h-screen bg-white" style={{ color: ink }}>
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-3 flex items-center gap-3">
          <span
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white"
            style={{ backgroundColor: primary }}
          >
            🎬
          </span>
          <h1 className="text-xl sm:text-2xl font-bold">
            Snacks <span style={{ color: primary }}>Shop</span>
          </h1>

          <div className="ml-auto flex items-center gap-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search snacks..."
              className="rounded-full px-4 py-2 text-sm shadow-sm focus:outline-none focus:ring-2 w-40 sm:w-64"
              style={{ border: `2px solid ${primary}` }}
            />
            <button
              className="relative rounded-full px-4 py-2 text-white font-semibold"
              style={{ backgroundColor: primary }}
              onClick={() => setIsCartOpen(true)}
            >
              Cart
              {count > 0 && (
                <span className="absolute -top-2 -right-2 text-xs rounded-full px-2 py-0.5 bg-black text-white">
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <h1 className="text-xl sm:text-6xl font-bold flex items-center justify-center mt-6">
        Order Here <span style={{ color: primary, marginLeft: 5 }}> Now</span>
      </h1>
      {/* Booking Details */}
      {booking && (
        <div className="max-w-7xl mx-auto my-6 bg-white border rounded-xl px-4 py-3 shadow-sm">
          <h2 className="font-bold text-lg mb-2">Booking Details</h2>
          <p>
            <b>Name:</b> {booking.name}
          </p>
          <p>
            <b>Email:</b> {booking.email}
          </p>
          <p>
            <b>Phone:</b> {booking.phone}
          </p>
          <p>
            <b>Movie:</b> {booking.movieName}
          </p>
          <p>
            <b>ShowDate:</b>{" "}
            {new Date(booking.date).toLocaleDateString("en-GB", {
              day: "2-digit",
              month: "short",
              year: "numeric",
            })}
          </p>
          <p>
            <b>ShowTime:</b> {booking.timing}
          </p>
          <p>
            <b>Seats:</b>{" "}
            {Array.isArray(booking.seatNumbers)
              ? booking.seatNumbers.map((s: any) => s.seat).join(", ")
              : ""}
          </p>
        </div>
      )}

      {/* Body */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-12 py-6 sm:py-10 space-y-10">
        {Object.entries(filtered).map(([category, snacks]) => (
          <section key={category}>
            <h2
              className="text-2xl sm:text-3xl font-bold mb-6 text-center underline underline-offset-8"
              style={{ textDecorationColor: primary }}
            >
              {category}
            </h2>

            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
              {snacks.map((snack: any) => {
                const qty = getQty(snack._id);
                return (
                  <div
                    key={snack._id}
                    className="bg-white rounded-xl border overflow-hidden shadow-sm hover:shadow-md transition"
                  >
                    {/* Image Click = add to cart */}
                    <div
                      className="relative aspect-[4/2.2] overflow-hidden cursor-pointer group"
                      // onClick={() => addOne(snack._id)}
                      onClick={() => setSelectedSnack(snack)}
                      role="button"
                      aria-label={`Add ${snack.name} to cart`}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          addOne(snack._id);
                        }
                      }}
                    >
                      <img
                        src={snack.img}
                        alt={snack.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        loading="lazy"
                      />

                      {/* Qty overlay (top-right) */}
                      {/* <div className="absolute right-2 top-2">
                          {qty > 0 ? (
                            <div className="flex items-center gap-2 bg-white/90 backdrop-blur rounded-full px-2 py-1 shadow">
                              <button
                                className="h-6 w-6 rounded-full border flex items-center justify-center"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  subOne(snack._id);
                                }}
                                aria-label={`Decrease ${snack.name}`}
                              >
                                −
                              </button>
                              <span className="min-w-6 text-center text-sm">{qty}</span>
                              <button
                                className="bg-white/90 backdrop-blur rounded-full px-2.5 py-1 text-xs font-semibold shadow hover:bg-white"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  addOne(snack._id);
                                }}
                                aria-label={`Add ${snack.name}`}
                              >
                                +
                              </button>

                            </div>
                          ) : (
                            <button
                              className="bg-white/90 backdrop-blur rounded-full px-2.5 py-1 text-xs font-semibold shadow hover:bg-white"
                              onClick={(e) => {
                                e.stopPropagation();
                                addOne(snack._id);
                              }}
                              aria-label={`Add ${snack.name}`}
                            >
                              + Add
                            </button>
                          )}
                        </div> */}
                    </div>

                    {/* Content */}
                    {/* Content */}
                    <div className="p-4 text-center flex flex-col items-center gap-3">
                      <p
                        className="font-semibold text-base sm:text-lg"
                        style={{ color: ink }}
                      >
                        {snack.name}
                      </p>
                      <p className="text-sm text-gray-600">SEK{snack.price}</p>

                      {/* ✅ Add button / Quantity controls */}
                      {qty > 0 ? (
                        <div className="flex items-center justify-center gap-3 mt-2">
                          <button
                            className="h-9 w-9 rounded-full border flex items-center justify-center text-lg hover:bg-gray-100"
                            onClick={(e) => {
                              e.stopPropagation();
                              subOne(snack._id);
                            }}
                          >
                            −
                          </button>
                          <span className="min-w-[2rem] text-center font-semibold">
                            {qty}
                          </span>
                          <button
                            className="h-9 w-9 rounded-full bg-green-500 text-white flex items-center justify-center text-lg hover:bg-green-600 transition"
                            onClick={(e) => {
                              e.stopPropagation();
                              addOne(snack._id);
                            }}
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          className="mt-2 bg-[#E54343] text-white text-sm font-semibold rounded-full px-5 py-2 hover:bg-red-600 transition"
                          onClick={(e) => {
                            e.stopPropagation();
                            addOne(snack._id);
                          }}
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        {/* Bottom summary (always visible) */}
        {/* ✅ Smart Floating Checkout Bar */}
        <div
          className={`${
            isNearFooter ? "absolute bottom-[4000px]" : "fixed bottom-4"
          } left-1/2 -translate-x-1/2 w-[90%] sm:w-[80%] md:w-[60%] lg:w-[50%] z-50 transition-all duration-300`}
        >
          <div className="bg-white border shadow-2xl rounded-3xl px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <span className="text-sm sm:text-base">
                Items: <b>{count}</b>
              </span>
              <span className="text-sm sm:text-base">
                Total: <b>SEK{total}</b>
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={handleCheckout}
                className="rounded-full px-6 py-2 text-white text-sm sm:text-base font-semibold shadow-md hover:opacity-90 transition"
                style={{ backgroundColor: primary }}
              >
                Checkout
              </button>

              <button
                onClick={handleOrderLater}
                className="rounded-full px-6 py-2 text-sm sm:text-base font-semibold border border-gray-300 text-gray-700 hover:bg-gray-100 transition"
              >
                Order Later
              </button>
            </div>
          </div>
        </div>
      </main>
      {/* ✅ Snack Details Popup */}
      {selectedSnack && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] px-4"
          onClick={() => setSelectedSnack(null)}
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-md w-full relative shadow-2xl animate-[slideUp_0.3s_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-800 text-2xl font-bold"
              onClick={() => setSelectedSnack(null)}
            >
              ×
            </button>

            {/* Snack Image */}
            <img
              src={selectedSnack.img}
              alt={selectedSnack.name}
              className="w-full h-48 object-cover rounded-lg mb-4"
            />

            {/* Details */}
            <h2 className="text-2xl font-bold mb-2">{selectedSnack.name}</h2>
            <p className="text-gray-700 mb-3 text-lg font-semibold">
              Price: SEK{selectedSnack.price}
            </p>
            <p className="text-gray-600 mb-4">
            "Snacks in hand, magic on screen."
            </p>

            {/* Quantity Controls */}
            <div className="flex items-center justify-center gap-5 mb-5">
              <button
                className="h-10 w-10 rounded-full border flex items-center justify-center text-xl"
                onClick={() => subOne(selectedSnack._id)}
              >
                −
              </button>
              <span className="text-lg font-semibold">
                {getQty(selectedSnack._id)}
              </span>
              <button
                className="h-10 w-10 rounded-full bg-green-500 text-white flex items-center justify-center text-xl hover:bg-green-600"
                onClick={() => addOne(selectedSnack._id)}
              >
                +
              </button>
            </div>

            {/* Add to Cart Button */}
            <button
              onClick={() => {
                addOne(selectedSnack._id);
                setSelectedSnack(null);
              }}
              className="w-full bg-green-500 text-white font-semibold py-3 rounded-full hover:bg-green-600 transition"
            >
              Add to Cart
            </button>
          </div>
        </div>
      )}

      {/* ✅ Full Cart Popup */}
      {isCartOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] px-4"
          onClick={() => setIsCartOpen(false)}
        >
          <div
            className="bg-white rounded-2xl p-6 max-w-lg w-full relative shadow-2xl animate-[slideUp_0.3s_ease-out] max-h-[80vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close button */}
            <button
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-800 text-2xl font-bold"
              onClick={() => setIsCartOpen(false)}
            >
              ×
            </button>

            <h2 className="text-2xl font-bold mb-4 text-center">
              🛒 Your Cart
            </h2>

            {cartList.length > 0 ? (
              <>
                {cartList.map((item) => (
                  <div
                    key={item._id}
                    className="flex items-center justify-between border-b pb-3 mb-3"
                  >
                    <div className="flex items-center gap-3">
                      <img
                        src={item.img}
                        alt={item.name}
                        className="w-14 h-14 rounded-md object-cover"
                      />
                      <div>
                        <p className="font-semibold text-gray-800">
                          {item.name}
                        </p>
                        <p className="text-sm text-gray-600">
                          SEK{item.price} × {item.qty}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-sm font-bold text-gray-800">
                        SEK{item.lineTotal}
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <button
                          className="h-7 w-7 rounded-full border flex items-center justify-center text-sm"
                          onClick={() => subOne(item._id)}
                        >
                          −
                        </button>
                        <span className="text-sm font-semibold">
                          {item.qty}
                        </span>
                        <button
                          className="h-7 w-7 rounded-full bg-green-500 text-white flex items-center justify-center text-sm hover:bg-green-600"
                          onClick={() => addOne(item._id)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="flex justify-between items-center mt-4 border-t pt-4">
                  <span className="text-lg font-semibold">Total:</span>
                  <span className="text-lg font-bold">SEK{total}</span>
                </div>

                <button
                  onClick={() => {
                    setIsCartOpen(false);
                    handleCheckout();
                  }}
                  className="w-full mt-4 bg-[#E54343] text-white font-semibold py-3 rounded-full hover:bg-red-600 transition"
                >
                  Checkout
                </button>
              </>
            ) : (
              <p className="text-center text-gray-500 py-10">
                Your cart is empty 😔
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
