import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useParams, useNavigate } from "react-router-dom";
import { backend_url } from "@/config";

interface SnackItem {
  _id: string;
  name: string;
  price: number;
  img: string;
  category: string;
  description?: string;
}

interface CartItem extends SnackItem {
  qty: number;
  lineTotal: number;
}

export default function UserSnacksShop() {
  const { bookingid, email } = useParams<{ bookingid: string; email: string }>();
  const navigate = useNavigate();

  const primary = "#E54343";
  const ink = "#060606";

  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [snacksData, setSnacksData] = useState<SnackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState<any>(null);
  const [existingOrder, setExistingOrder] = useState<any>(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [selectedSnack, setSelectedSnack] = useState<SnackItem | null>(null);
  const [checkingOrder, setCheckingOrder] = useState(true);

  const backend = backend_url;

  // Check if order exists on component mount
  useEffect(() => {
    const checkExistingOrder = async () => {
      if (!bookingid || !email) {
        navigate("/mybookings");
        return;
      }
      
      try {
        const res = await axios.get(`${backend}/snacksorder/get/${bookingid}`);
        
        if (res.data.success && res.data.orders?.length > 0) {
          const order = res.data.orders[0];
          const prefill: Record<string, number> = {};

          order.items.forEach((item: any) => {
            prefill[item.snackId] = item.qty;
          });

          setCart(prefill);
          setExistingOrder(order);
        } else {
          // If no order exists, redirect to create order page
          console.log("No existing order found, redirecting to create order...");
          navigate(`/booking/${bookingid}/${email}/ordersnack`);
          return;
        }
      } catch (error: any) {
        console.error("Error checking existing order:", error);
        
        // If 404 or other error, redirect to create order
        if (error.response?.status === 404 || !error.response) {
          console.log("Order endpoint not found or no order exists");
          navigate(`/booking/${bookingid}/${email}/ordersnack`);
          return;
        } else {
          // For other errors, show message but stay on page
          console.warn("Could not check order status, allowing edit mode");
        }
      } finally {
        setCheckingOrder(false);
      }
    };

    checkExistingOrder();
  }, [backend, bookingid, email, navigate]);

  // Fetch booking details
  useEffect(() => {
    const fetchBooking = async () => {
      if (!bookingid) return;
      
      try {
        const res = await axios.get(`${backend}/dashboard/booking/${bookingid}`);
        if (res.data.success) {
          setBooking(res.data.data);
        }
      } catch (err) {
        console.error("Error fetching booking:", err);
      }
    };
    
    fetchBooking();
  }, [backend, bookingid]);

  // Fetch snacks based on movie
  useEffect(() => {
    const fetchSnacks = async () => {
      if (!booking?.movieId) return;
      
      try {
        const res = await axios.get(`${backend}/snacks/getsnackbymovie/${booking.movieId}`);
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

  // Cart helpers
  const getQty = (id: string): number => cart[id] || 0;

  const addOne = (id: string) => {
    setCart(prev => {
      const currentQty = prev[id] || 0;
      const newQty = currentQty === 0 ? 5 : currentQty + 1;
      return { ...prev, [id]: newQty };
    });
  };

  const subOne = (id: string) => {
    setCart(prev => {
      const currentQty = prev[id] || 0;
      const newQty = currentQty - 1;
      return { ...prev, [id]: newQty < 5 ? 0 : newQty };
    });
  };

  const buildCartList = (): CartItem[] => {
    return Object.entries(cart)
      .filter(([, qty]) => qty > 0)
      .map(([id, qty]) => {
        const item = snacksData.find((i: SnackItem) => i._id === id);
        const price = item?.price || 0;
        return {
          ...item!,
          qty,
          lineTotal: price * qty
        };
      });
  };

  const cartList = buildCartList();
  const total = cartList.reduce((sum, item) => sum + item.lineTotal, 0);
  const itemCount = cartList.reduce((sum, item) => sum + item.qty, 0);

  // Handle checkout - update existing order
  const handleCheckout = async () => {
    if (cartList.length === 0) {
      alert("🛒 Your cart is empty!");
      return;
    }

    const orderPayload = {
      userPhone: booking?.phone || "",
      Seats: booking?.seatNumbers || [],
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
      // Update existing order
      const res = await axios.put(
        `${backend}/snacksorder/update/${bookingid}`,
        orderPayload
      );
      
      if (res.data.success) {
        alert("✅ Snack order updated successfully!");
        setCart({});
        navigate("/mybookings");
      } else {
        alert("❌ Failed to update snack order!");
      }
    } catch (error: any) {
      console.error("Checkout error:", error);
      
      // If update fails, try to create as fallback or redirect
      if (error.response?.status === 404) {
        alert("⚠ Order not found. Redirecting to create new order...");
        navigate(`/booking/${bookingid}/${email}/ordersnack`);
      } else {
        alert("⚠ Something went wrong during checkout!");
      }
    }
  };

  const handleOrderLater = () => {
    setCart({});
    navigate("/mybookings");
  };

  // Group snacks by category
  const groupedData = useMemo(() => {
    const grouped: Record<string, SnackItem[]> = {
      Vegetarian: [],
      "Non Vegetarian": [],
      Juice: [],
    };
    
    snacksData.forEach(snack => {
      if (grouped[snack.category]) {
        grouped[snack.category].push(snack);
      }
    });
    
    return grouped;
  }, [snacksData]);

  // Filter snacks by search query
  const filteredData = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groupedData;
    
    const filtered: Record<string, SnackItem[]> = {};
    Object.entries(groupedData).forEach(([category, items]) => {
      filtered[category] = items.filter(s => 
        s.name.toLowerCase().includes(q)
      );
    });
    
    return filtered;
  }, [query, groupedData]);

  // Loading states
  if (checkingOrder) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: primary }}></div>
          <p className="text-lg">Checking order status...</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 mx-auto mb-4" style={{ borderColor: primary }}></div>
          <p className="text-lg">Loading snacks...</p>
        </div>
      </div>
    );
  }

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
            Edit Snack <span style={{ color: primary }}>Order</span>
          </h1>
          <p className="text-sm text-gray-600 ml-2">(Modify your existing order)</p>
          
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
              {itemCount > 0 && (
                <span className="absolute -top-2 -right-2 text-xs rounded-full px-2 py-0.5 bg-black text-white">
                  {itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Booking Details */}
      {booking && (
        <div className="max-w-7xl mx-auto my-6 bg-white border rounded-xl px-6 py-4 shadow-sm">
          <h2 className="font-bold text-xl mb-3" style={{ color: primary }}>Booking Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <p className="font-semibold">Name:</p>
              <p className="text-gray-700">{booking.name}</p>
            </div>
            <div>
              <p className="font-semibold">Email:</p>
              <p className="text-gray-700">{booking.email}</p>
            </div>
            <div>
              <p className="font-semibold">Phone:</p>
              <p className="text-gray-700">{booking.phone}</p>
            </div>
            <div>
              <p className="font-semibold">Movie:</p>
              <p className="text-gray-700">{booking.movieName}</p>
            </div>
            <div>
              <p className="font-semibold">Show Date:</p>
              <p className="text-gray-700">
                {new Date(booking.date).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
              </p>
            </div>
            <div>
              <p className="font-semibold">Show Time:</p>
              <p className="text-gray-700">{booking.timing}</p>

            </div>
            <div className="sm:col-span-2 md:col-span-3">
              <p className="font-semibold">Seats:</p>
              <p className="text-gray-700">
                {Array.isArray(booking.seatNumbers)
                  ? booking.seatNumbers.map((s: any) => s.seat).join(", ")
                  : ""}
              </p>
            </div>
          </div>
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-yellow-800 text-sm">
              <span className="font-semibold">Note:</span> You are editing your existing snack order. 
              Make your changes and click "Update Order" to save.
            </p>
          </div>
        </div>
      )}

      {/* Snack Categories */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 space-y-12">
        {Object.entries(filteredData).map(([category, snacks]) => (
          snacks.length > 0 && (
            <section key={category} className="space-y-6">
              <h2
                className="text-2xl sm:text-3xl font-bold text-center pb-2 border-b-2"
                style={{ borderColor: primary, color: ink }}
              >
                {category}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {snacks.map((snack) => {
                  const qty = getQty(snack._id);
                  return (
                    <div
                      key={snack._id}
                      className="bg-white rounded-xl border overflow-hidden shadow-sm hover:shadow-md transition-all duration-300 hover:-translate-y-1"
                    >
                      <div
                        className="relative aspect-[4/3] overflow-hidden cursor-pointer"
                        onClick={() => setSelectedSnack(snack)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedSnack(snack);
                          }
                        }}
                      >
                        <img
                          src={snack.img}
                          alt={snack.name}
                          className="h-full w-full object-cover hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                        {qty > 0 && (
                          <div className="absolute top-2 right-2">
                            <div className="bg-white/90 backdrop-blur rounded-full px-3 py-1 shadow flex items-center gap-2">
                              <button
                                className="h-6 w-6 rounded-full border flex items-center justify-center hover:bg-gray-100"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  subOne(snack._id);
                                }}
                                aria-label={`Decrease ${snack.name}`}
                              >
                                −
                              </button>
                              <span className="text-sm font-semibold min-w-6 text-center">{qty}</span>
                              <button
                                className="h-6 w-6 rounded-full border flex items-center justify-center hover:bg-gray-100"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  addOne(snack._id);
                                }}
                                aria-label={`Increase ${snack.name}`}
                              >
                                +
                              </button>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="p-4">
                        <h3 className="font-semibold text-lg mb-1">{snack.name}</h3>
                        <p className="text-gray-600 mb-3">SEK {snack.price.toFixed(2)}</p>
                        
                        {qty > 0 ? (
                          <div className="flex items-center justify-between">
                            <button
                              className="h-8 w-8 rounded-full border flex items-center justify-center hover:bg-gray-100"
                              onClick={() => subOne(snack._id)}
                            >
                              −
                            </button>
                            <span className="font-semibold">{qty}</span>
                            <button
                              className="h-8 w-8 rounded-full border flex items-center justify-center hover:bg-gray-100"
                              onClick={() => addOne(snack._id)}
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            className="w-full bg-[#E54343] text-white font-semibold py-2 rounded-lg hover:bg-red-600 transition"
                            onClick={() => addOne(snack._id)}
                          >
                            + Add to Cart
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )
        ))}
      </main>

      {/* Floating Update Bar */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[95%] max-w-2xl z-50">
        <div className="bg-white border shadow-2xl rounded-2xl px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <div className="text-center">
              <p className="text-sm text-gray-600">Items</p>
              <p className="font-bold text-lg">{itemCount}</p>
            </div>
            <div className="text-center">
              <p className="text-sm text-gray-600">Total</p>
              <p className="font-bold text-lg">SEK {total.toFixed(2)}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <button
              onClick={handleCheckout}
              className="rounded-full px-8 py-3 text-white font-semibold shadow-lg hover:opacity-90 transition min-w-[140px]"
              style={{ backgroundColor: primary }}
              disabled={itemCount === 0}
            >
              Update Order
            </button>
            
            <button
              onClick={handleOrderLater}
              className="rounded-full px-8 py-3 font-semibold border-2 hover:bg-gray-50 transition min-w-[120px]"
              style={{ borderColor: primary, color: primary }}
            >
              Cancel
            </button>
          </div>
        </div>
      </div>

      {/* Cart Popup Modal */}
      {isCartOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
          <div 
            className="bg-white rounded-2xl max-w-md w-full max-h-[80vh] overflow-y-auto animate-slideUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white px-6 py-4 border-b flex items-center justify-between">
              <h2 className="text-2xl font-bold">🛒 Your Cart</h2>
              <button
                className="text-2xl text-gray-500 hover:text-gray-800"
                onClick={() => setIsCartOpen(false)}
              >
                ×
              </button>
            </div>
            
            <div className="p-6">
              {cartList.length > 0 ? (
                <>
                  <div className="space-y-4">
                    {cartList.map((item) => (
                      <div key={item._id} className="flex items-center gap-4 pb-4 border-b">
                        <img
                          src={item.img}
                          alt={item.name}
                          className="w-16 h-16 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <h3 className="font-semibold">{item.name}</h3>
                          <p className="text-sm text-gray-600">SEK {item.price.toFixed(2)} each</p>
                          <div className="flex items-center gap-2 mt-2">
                            <button
                              className="h-8 w-8 rounded-full border flex items-center justify-center"
                              onClick={() => subOne(item._id)}
                            >
                              −
                            </button>
                            <span className="font-semibold min-w-8 text-center">{item.qty}</span>
                            <button
                              className="h-8 w-8 rounded-full border flex items-center justify-center"
                              onClick={() => addOne(item._id)}
                            >
                              +
                            </button>
                            <span className="ml-auto font-semibold">
                              SEK {item.lineTotal.toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div className="mt-6 pt-4 border-t">
                    <div className="flex justify-between items-center mb-6">
                      <span className="text-lg font-semibold">Total Amount:</span>
                      <span className="text-2xl font-bold" style={{ color: primary }}>
                        SEK {total.toFixed(2)}
                      </span>
                    </div>
                    
                    <div className="flex flex-col gap-3">
                      <button
                        onClick={() => {
                          setIsCartOpen(false);
                          handleCheckout();
                        }}
                        className="w-full bg-[#E54343] text-white font-semibold py-3 rounded-lg hover:bg-red-600 transition"
                      >
                        Update Order
                      </button>
                      <button
                        onClick={() => setIsCartOpen(false)}
                        className="w-full border-2 py-3 rounded-lg font-semibold hover:bg-gray-50 transition"
                        style={{ borderColor: primary, color: primary }}
                      >
                        Continue Shopping
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-12">
                  <div className="text-6xl mb-4">🛒</div>
                  <p className="text-gray-500 text-lg">Your cart is empty</p>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="mt-4 px-6 py-2 rounded-lg font-semibold"
                    style={{ backgroundColor: primary, color: "white" }}
                  >
                    Browse Snacks
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Snack Details Modal */}
      {selectedSnack && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
          <div 
            className="bg-white rounded-2xl max-w-md w-full animate-slideUp"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative">
              <img
                src={selectedSnack.img}
                alt={selectedSnack.name}
                className="w-full h-64 object-cover rounded-t-2xl"
              />
              <button
                className="absolute top-4 right-4 h-10 w-10 bg-white/90 rounded-full flex items-center justify-center text-2xl hover:bg-white"
                onClick={() => setSelectedSnack(null)}
              >
                ×
              </button>
            </div>
            
            <div className="p-6">
              <h2 className="text-2xl font-bold mb-2">{selectedSnack.name}</h2>
              <p className="text-lg font-semibold mb-4" style={{ color: primary }}>
                SEK {selectedSnack.price.toFixed(2)}
              </p>
              <p className="text-gray-600 mb-6">
                {selectedSnack.description || "Delicious snack perfect for your movie experience."}
              </p>
              
              <div className="space-y-4">
                <div className="flex items-center justify-center gap-6">
                  <button
                    className="h-12 w-12 rounded-full border-2 flex items-center justify-center text-xl hover:bg-gray-50"
                    onClick={() => subOne(selectedSnack._id)}
                  >
                    −
                  </button>
                  <span className="text-2xl font-bold min-w-12 text-center">
                    {getQty(selectedSnack._id)}
                  </span>
                  <button
                    className="h-12 w-12 rounded-full border-2 flex items-center justify-center text-xl hover:bg-gray-50"
                    onClick={() => addOne(selectedSnack._id)}
                  >
                    +
                  </button>
                </div>
                
                <button
                  onClick={() => {
                    addOne(selectedSnack._id);
                    setSelectedSnack(null);
                  }}
                  className="w-full bg-green-500 text-white font-semibold py-3 rounded-lg hover:bg-green-600 transition"
                >
                  {getQty(selectedSnack._id) > 0 ? "Update Cart" : "Add to Cart"}
                </button>
                
                <button
                  onClick={() => setSelectedSnack(null)}
                  className="w-full border-2 py-3 rounded-lg font-semibold hover:bg-gray-50 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add CSS animation */}
      <style>{`
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
      `}</style>
    </div>
  );
}