import { useEffect, useRef, useState, useMemo } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Film, Menu, X, User } from "lucide-react";

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const profileRef = useRef<HTMLDivElement | null>(null);

  // ✅ Read user instantly from sessionStorage on first render (fixes refresh issue)
  const storedUser = JSON.parse(sessionStorage.getItem("user"));
  const [userName, setUserName] = useState(storedUser?.fullName || "");
  const [userEmail, setUserEmail] = useState(storedUser?.email || "");
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  // ✅ Listen for login/logout updates (from anywhere in the app)
  useEffect(() => {
    const updateUser = () => {
      const updatedUser = JSON.parse(sessionStorage.getItem("user"));
      if (updatedUser) {
        setUserName(updatedUser.fullName);
        setUserEmail(updatedUser.email);
      } else {
        setUserName("");
        setUserEmail("");
      }
    };

    window.addEventListener("storage", updateUser);
    window.addEventListener("userChange", updateUser);

    return () => {
      window.removeEventListener("storage", updateUser);
      window.removeEventListener("userChange", updateUser);
    };
  }, []);

  // ✅ Navbar Links
  const navLinks = useMemo(
    () => [
       { name: "My Bookings", path: "/mybookings" },
      { name: "Movies", scrollTo: "now-showing" as const },
      { name: "About Us", path: "/about" },
      { name: "Contact", path: "/contact" },
    ],
    []
  );

  const isActive = (path?: string) => !!path && location.pathname === path;

  const scrollToSection = (id: string) => {
    const section = document.getElementById(id);
    if (section) section.scrollIntoView({ behavior: "smooth" });
  };

  const handleMoviesClick = () => {
    if (location.pathname === "/") {
      scrollToSection("now-showing");
      return;
    }
    navigate("/");
    requestAnimationFrame(() => {
      setTimeout(() => scrollToSection("now-showing"), 150);
    });
  };

  useEffect(() => {
    setIsMobileOpen(false);
    setShowProfileMenu(false);
  }, [location.pathname]);

  // ✅ Close profile dropdown when clicked outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        profileRef.current &&
        !profileRef.current.contains(e.target as Node)
      ) {
        setShowProfileMenu(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ✅ Profile Dropdown
  const ProfileMenu = () => (
    <div className="absolute right-0 top-10 w-64 bg-white border shadow-lg rounded-lg p-4 z-[999] animate-[fadeIn_0.2s_ease]">
      <div className="pb-3 border-b">
        <p className="font-semibold text-black">{userName || "User Name"}</p>
        <p className="text-sm text-gray-600">{userEmail || "user@gmail.com"}</p>
      </div>

      <div className="flex flex-col gap-3 py-3">
        <Link to="/mybookings" className="hover:text-blue-600 text-black">
          My Bookings
        </Link>
      </div>

      <button
        onClick={() => {
          sessionStorage.removeItem("user");
          window.dispatchEvent(new Event("userChange")); // ✅ trigger instant update
          setUserName("");
          setUserEmail("");
          navigate("/login");
        }}
        className="w-full bg-red-500 text-white py-2 rounded-md hover:bg-red-600"
      >
        Logout
      </button>
    </div>
  );

  return (
    <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur border-b border-border">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <img
              src="/assets/logo.png"
              alt="Tamil Film Sweden Logo"
              className="h-12 md:h-16 lg:h-20 w-auto object-contain"
            />
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center gap-8">
            {navLinks.map((link, index) =>
              "scrollTo" in link ? (
                <button
                  key={index}
                  onClick={handleMoviesClick}
                  className="font-medium hover:text-blue-500"
                >
                  {link.name}
                </button>
              ) : (
                <Link
                  key={index}
                  to={link.path!}
                  className={`font-medium hover:text-blue-500 ${
                    isActive(link.path) ? "text-accent font-bold" : ""
                  }`}
                >
                  {link.name}
                </Link>
              )
            )}

            {/* ✅ Login or Profile */}
            {userEmail ? (
              <div
                ref={profileRef}
                onClick={() => setShowProfileMenu((prev) => !prev)}
                className="cursor-pointer relative"
              >
                <User className="h-6 w-6 rounded-full hover:text-blue-500 hover:scale-110 transition" />
                {showProfileMenu && <ProfileMenu />}
              </div>
            ) : (
              <button
                onClick={() => navigate("/login")}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
              >
                Login
              </button>
            )}
          </div>

          {/* Mobile Icon */}
          <button
            onClick={() => setIsMobileOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg hover:bg-muted"
          >
            {isMobileOpen ? (
              <X className="h-6 w-6" />
            ) : (
              <Menu className="h-6 w-6" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileOpen && (
          <div className="md:hidden fixed left-0 right-0 top-16 bg-white border shadow-lg animate-[fadeIn_0.2s_ease] z-50">
            <div className="flex flex-col gap-2 p-3">
              {navLinks.map((link, index) =>
                "scrollTo" in link ? (
                  <button
                    key={index}
                    onClick={() => {
                      handleMoviesClick();
                      setIsMobileOpen(false);
                    }}
                    className="rounded-lg px-4 py-3 text-left hover:bg-gray-100"
                  >
                    {link.name}
                  </button>
                ) : (
                  <Link
                    key={index}
                    to={link.path!}
                    onClick={() => setIsMobileOpen(false)}
                    className={`rounded-lg px-4 py-3 hover:bg-gray-100 ${
                      isActive(link.path) ? "text-blue-600 font-bold" : ""
                    }`}
                  >
                    {link.name}
                  </Link>
                )
              )}

              {/* ✅ Mobile Profile Section */}
              {userEmail ? (
                <div className="border-t pt-3">
                  <p className="font-semibold text-black">{userName}</p>
                  <p className="text-sm text-gray-600 mb-2">{userEmail}</p>
                  <Link
                    to="/mybookings"
                    onClick={() => setIsMobileOpen(false)}
                    className="block text-black hover:text-blue-600 mb-2"
                  >
                    My Bookings
                  </Link>
                  <button
                    onClick={() => {
                      sessionStorage.removeItem("user");
                      window.dispatchEvent(new Event("userChange"));
                      setUserName("");
                      setUserEmail("");
                      setIsMobileOpen(false);
                      navigate("/login");
                    }}
                    className="w-full bg-red-500 text-white py-2 rounded-md hover:bg-red-600"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setIsMobileOpen(false);
                    navigate("/login");
                  }}
                  className="w-full bg-blue-600 text-white py-2 rounded-md hover:bg-blue-700 mt-2"
                >
                  Login
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
