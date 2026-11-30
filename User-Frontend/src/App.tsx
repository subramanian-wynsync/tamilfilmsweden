import React, { Suspense, lazy, useMemo } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ScrollToTop from "./components/components/ScrollTop";
import ProtectedRoute from "./components/ProtectedRoute";
import MyBookings from "./components/BookTicket/myBookings";
import EditSnackOrder from "./components/snacksOrder/EditSnackOrder";
// import { ToastProvider, ToastViewport } from "@/components/ui/toast";

import { Toaster } from "@/components/ui/toaster";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import BookTickett from "./editTicket/BookTicket/BookTicket";
import VerifyOTP from "./pages/VerifyOTP";
const MainMoviePage = lazy(() => import("./pages/MainMoviePage"));
const Movies = lazy(() => import("./pages/Movies"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const NotFound = lazy(() => import("./pages/NotFound"));
const BookTicket = lazy(() => import("./components/BookTicket/BookTicket"));
const UserSnacksShop = lazy(
  () => import("./components/snacksOrder/UserSnacksShop")
);
const Hero = lazy(() => import("./components/components/Hero"));
const Login = lazy(() => import("./pages/Login"));
const Terms = lazy(() => import("./pages/legal/Terms"));
const PrivacyPolicy = lazy(() => import("./pages/legal/PrivacyPolicy"));
import CookieConsent from "./components/CookieConsent";
import PageTracker from "./components/PageTracker";

const App: React.FC = () => {
  const queryClient = useMemo(() => new QueryClient(), []);

  return (
    <BrowserRouter>
      <QueryClientProvider client={queryClient}>
        <ScrollToTop />
        <PageTracker />
        <div className="flex flex-col min-h-screen">
          <Navbar />
          <main className="flex-1">
            <Suspense
              fallback={
                <div className="flex items-center justify-center h-[60vh] text-white text-lg">
                  Loading...
                </div>
              }
            >
              <Routes>
                {/* ✅ Public routes */}
                <Route path="/" element={<MainMoviePage />} />
                <Route path="/hero" element={<Hero />} />
                <Route path="/movie/:title/:id" element={<Movies />} />
                <Route path="/about" element={<About />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy-policy" element={<PrivacyPolicy />} />
                <Route path="/login" element={<Login />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<ResetPassword />} />
                <Route path="/verifyotp" element={<VerifyOTP />} />


                {/* ✅ Protected routes */}
                <Route
                  path="/book-ticket/:id"
                  element={
                    <ProtectedRoute>
                      <BookTicket />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/book-ticket/editticket/:id"
                  element={
                    <ProtectedRoute>
                      <BookTickett/>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/booking/:bookingid/:email/ordersnack"
                  element={
                    <ProtectedRoute>
                      <UserSnacksShop />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/booking/:bookingid/:email/editsnack"
                  element={
                    <ProtectedRoute>
                      <EditSnackOrder />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/mybookings"
                  element={
                    <ProtectedRoute>
                      <MyBookings />
                    </ProtectedRoute>
                  }
                />

                {/* Fallback */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
          <CookieConsent />
        </div>
        {/* ✅ THIS IS WHAT WAS MISSING */}
        <Toaster />
      </QueryClientProvider>
    </BrowserRouter>
  );
};
// Prefetch critical routes to reduce delay after first load
if ('requestIdleCallback' in window) {
  requestIdleCallback(() => {
    import('./pages/MainMoviePage');
    import('./components/Navbar');
    import('./components/Footer');
  });
} else {
  // fallback for Safari
  setTimeout(() => {
    import('./pages/MainMoviePage');
    import('./components/Navbar');
    import('./components/Footer');
  }, 200);
}


export default App;
