"use client";

import {
  Film,
  Menu,
  X,
  ChevronDown,
  KeyRound,
  LogOut,
  User2,
} from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useMemo, useState } from "react";

import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

type NavItem = {
  name: string;
  path: string;
  permission?: "movie" | "revenue" | "scanner";
  adminOnly?: boolean;
};

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isLoggedIn =
    sessionStorage.getItem("isLoggedIn") === "true" ||
    sessionStorage.getItem("isLoggedIn") === "true";

  const role =
    sessionStorage.getItem("role") || sessionStorage.getItem("role") || "agency";

  const username =
    sessionStorage.getItem("username") ||
    sessionStorage.getItem("username") ||
    "User";

  const email =
    sessionStorage.getItem("email") || sessionStorage.getItem("email") || "";

  // permissions saved when agency logs in
  let permissions: string[] = [];
  try {
    permissions = JSON.parse(sessionStorage.getItem("permissions") || "[]");
  } catch {
    permissions = [];
  }

  const handleLogout = () => {
    sessionStorage.clear();
    sessionStorage.removeItem("isLoggedIn");
    sessionStorage.removeItem("role");
    sessionStorage.removeItem("permissions");
    sessionStorage.removeItem("username");
    sessionStorage.removeItem("email");
    sessionStorage.removeItem("id");
    navigate("/", { replace: true });
  };

  const allLinks: NavItem[] = [
    { name: "Dashboard", path: "/dashboard" },

    { name: "Movies", path: "/movies", permission: "movie" },
    { name: "Revenue", path: "/revenue", permission: "revenue" },
    { name: "Scanner", path: "/scanner", permission: "scanner" },

    { name: "Snacks", path: "/snacks", adminOnly: true },
    { name: "Advertisment", path: "/advertisement", adminOnly: true },
    { name: "Manage", path: "/manage", adminOnly: true },
    { name: "Visitors", path: "/analytics", adminOnly: true },
  ];

  const navLinks = useMemo(() => {
    if (role === "admin") return allLinks;

    if (role === "scanner") {
      return allLinks.filter(
        (l) => l.path === "/scanner" || l.path === "/dashboard"
      );
    }

    // agency
    return allLinks.filter((l) => {
      if (l.path === "/dashboard") return true;
      if (l.adminOnly) return false;
      if (!l.permission) return false;
      return permissions.includes(l.permission);
    });
  }, [role, permissions]);

  if (!isLoggedIn) return null;

  return (
    <nav className="bg-card border-b border-border sticky top-0 z-50 backdrop-blur-sm bg-background/95">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        {/* Logo */}
        <Link to="/dashboard" className="flex items-center gap-2 group">
            <img
            src="/assets/logo.png"
            alt="Tamil Film Sweden Logo"
            className="h-18 md:h-18 lg:h-[60px] w-auto object-contain"
          />
        </Link>

        {/* Desktop Menu */}
        <div className="hidden md:flex items-center gap-4">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`px-3 py-2 rounded-lg font-medium transition-all ${
                location.pathname === link.path
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-foreground hover:bg-secondary"
              }`}
            >
              {link.name}
            </Link>
          ))}

          {/* ✅ 3-Item Dropdown instead of logout */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary hover:bg-secondary/80 transition">
                <User2 className="h-4 w-4" />
                <span className="font-medium">{username}</span>
                <ChevronDown className="h-4 w-4 opacity-70" />
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-56">
              {/* 1. user info */}
              <DropdownMenuLabel className="flex flex-col">
                <span className="font-semibold">{username}</span>
                <span className="text-xs text-muted-foreground truncate">
                  {email || "no-email"}
                </span>
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              {/* 2. password page */}
              <DropdownMenuItem
                onClick={() => navigate("/password")}
                className="cursor-pointer"
              >
                <KeyRound className="mr-2 h-4 w-4" />
                Password
              </DropdownMenuItem>

              {/* 3. logout */}
              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer text-destructive focus:text-destructive"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Mobile Hamburger */}
        <div className="md:hidden flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-md bg-gray-200 dark:bg-gray-700"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-card border-t border-border px-4 pb-4 space-y-2 animate-scale-in">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              onClick={() => setMobileMenuOpen(false)}
              className={`block w-full text-center px-4 py-2 rounded-lg font-medium transition-all ${
                location.pathname === link.path
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-foreground hover:bg-secondary"
              }`}
            >
              {link.name}
            </Link>
          ))}

          {/* Mobile dropdown-style actions */}
          <div className="border-t pt-3 mt-2 space-y-2">
            <div className="text-center text-sm">
              <p className="font-semibold">{username}</p>
              <p className="text-xs text-muted-foreground">
                {email || "no-email"}
              </p>
            </div>

            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate("/password");
              }}
              className="block w-full text-center px-4 py-2 rounded-lg bg-secondary hover:bg-secondary/80 transition"
            >
              Password
            </button>

            <button
              onClick={() => {
                handleLogout();
                setMobileMenuOpen(false);
              }}
              className="block w-full text-center px-4 py-2 rounded-lg border border-destructive text-destructive font-medium hover:bg-destructive hover:text-destructive-foreground transition-all"
            >
              Logout
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
