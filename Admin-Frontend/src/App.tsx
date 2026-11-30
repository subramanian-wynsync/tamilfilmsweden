
"use client";

import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Suspense, lazy } from "react";
import { useEffect } from "react";

import Navbar from "@/components/Navbar";
import Login from "./pages/Login";
import SnackDetails from "./components/SnackDetails";
import { useParams } from "react-router-dom";

const SnackDetailsWrapper = () => {
  const { movieId } = useParams<{ movieId: string }>();
  useEffect(() => {
  if (sessionStorage.getItem("loggedIn")) {
    import("./pages/Dashboard");
    import("./pages/Revenue");
    import("./pages/Movies");
  }
}, []);
  return movieId ? <SnackDetails movieId={movieId} /> : null;
};



// Lazy load all page components
const Dashboard = lazy(() => import("./pages/Dashboard"));
const Movies = lazy(() => import("./pages/Movies"));
const Revenue = lazy(() => import("./pages/Revenue"));
const Scanner = lazy(() => import("./pages/Scanner"));
const Contact = lazy(() => import("./pages/Contact"));
const SnacksPicker = lazy(() => import("./components/Snacks/SnacksPicker"));
const SnackRevenew = lazy(() => import("./components/Snacks/SnackRevenew"));
const SnacksCollector = lazy(() => import("./components/addcollectors/SnacksCollector"));
const CampaignToggle = lazy(() => import("./components/campaignmail/CampaignToggle"));
const Snacksdistrubute = lazy(() => import("./components/Snacks/Snacksdistrubute"));
const Manage = lazy(() => import("./pages/Manage"));
const PasswordSection = lazy(() => import("./pages/PasswordSection"));
const Collector = lazy(() => import("./pages/Collector"));
const Analytics = lazy(() => import("./pages/Analytics"));

const ProtectedRoute = lazy(() => import("./components/ProtectedRoute"));
const PermissionRoute = lazy(() => import("./components/PermissionRoute"));

const queryClient = new QueryClient();

// Loading fallback component
const LoadingFallback = () => (
  <div className="min-h-screen flex items-center justify-center">
    <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary"></div>
  </div>
);

// Layout for protected pages (Navbar + children routes)
const ProtectedLayout = () => (
  <div>
    <Navbar />
    <div className="p-4">
      <Outlet /> {/* Child pages handle lazy loading */}
    </div>
  </div>
);


// Main App component
const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        
        <BrowserRouter>
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
              {/* Public - Login doesn't need suspense since it's not lazy loaded */}
              <Route path="/" element={<Login />} />

              {/* All protected routes live here */}
              <Route
                element={
                  <ProtectedRoute allowedRoles={["admin", "agency", "scanner"]}>
                    <ProtectedLayout />
                  </ProtectedRoute>
                }
              >
                {/* Everyone logged-in can see dashboard */}
                <Route 
                  path="/dashboard" 
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <Dashboard />
                    </Suspense>
                  } 
                />

                {/* Permission-based pages (admin always allowed inside PermissionRoute) */}
                <Route
                  path="/movies"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <PermissionRoute allow={["movie"]}>
                        <Movies />
                      </PermissionRoute>
                    </Suspense>
                  }
                />

                <Route
                  path="/revenue"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <PermissionRoute allow={["revenue"]}>
                        <Revenue />
                      </PermissionRoute>
                    </Suspense>
                  }
                />

                <Route
                  path="/scanner"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <PermissionRoute allow={["scanner"]}>
                        <Scanner />
                      </PermissionRoute>
                    </Suspense>
                  }
                />

                {/* Admin-only pages */}
                <Route
                  path="/snacks"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <SnacksPicker />
                      </ProtectedRoute>
                    </Suspense>
                  }
                />

                <Route
                  path="/snacksrevenue"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <SnackRevenew />
                      </ProtectedRoute>
                    </Suspense>
                  }
                />
                
                <Route
                  path="/collectors"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <Collector />
                      </ProtectedRoute>
                    </Suspense>
                  }
                />

                <Route
                  path="/snackscollectorrevenue"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <SnacksCollector />
                      </ProtectedRoute>
                    </Suspense>
                  }
                />

                <Route
                  path="/advertisement"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <Contact />
                      </ProtectedRoute>
                    </Suspense>
                  }
                />

                <Route
                  path="/analytics"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <Analytics />
                      </ProtectedRoute>
                    </Suspense>
                  }
                />

                <Route
                  path="/campaign"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <CampaignToggle />
                      </ProtectedRoute>
                    </Suspense>
                  }
                />

                <Route
                  path="/snack-distribute"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <Snacksdistrubute />
                      </ProtectedRoute>
                    </Suspense>
                  }
                />

                {/* Manage only admin */}
                <Route
                  path="/manage"
                  element={
                    <Suspense fallback={<LoadingFallback />}>
                      <ProtectedRoute allowedRoles={["admin"]}>
                        <Manage />
                      </ProtectedRoute>
                    </Suspense>
                  }
                />
              </Route>
              
              <Route
                path="/password"
                element={
                  <Suspense fallback={<LoadingFallback />}>
                    <ProtectedRoute allowedRoles={["admin", "agency", "scanner"]}>
                      <PasswordSection />
                    </ProtectedRoute>
                  </Suspense>
                }
              />
<Route path="/snacks/:movieId" element={<SnackDetailsWrapper />} />

{/* Fallback */}
<Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;