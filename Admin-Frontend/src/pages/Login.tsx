"use client";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "sonner";
import { Film, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { backend_url } from "@/config";

const Login = () => {
  const backend = backend_url;
  const navigate = useNavigate();

  // ✅ DEFAULT username for admin users
  const [username, setUsername] = useState("admin");

  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!password.trim()) {
      toast.error("Please enter a password");
      return;
    }

    // ✅ legacy local admin passwords still work ONLY if username is empty
    const localPasswords = ["keerthi", "rangan", "kathis"];
    if (!username.trim() && localPasswords.includes(password.toLowerCase())) {
      sessionStorage.setItem("isLoggedIn", "true");
      sessionStorage.setItem("role", "admin");
      sessionStorage.setItem("isLoggedIn", "true");
      sessionStorage.setItem("role", "admin");

      sessionStorage.removeItem("permissions");
      sessionStorage.removeItem("permissions");

      toast.success("Admin login successful!");
      navigate("/dashboard", { replace: true });
      return;
    }

    try {
      // ✅ DB login for admin + agency
      if (username.trim()) {
        const res = await axios.post(`${backend}/adminAuth/login`, {
          username: username.trim(),
          password: password.trim(),
        });

        if (res.data.success) {
          const role = (res.data.role || "agency").toLowerCase();

          sessionStorage.setItem("isLoggedIn", "true");
          sessionStorage.setItem("isLoggedIn", "true");
          sessionStorage.setItem("role", role);
          sessionStorage.setItem("role", role);

          sessionStorage.setItem("id", res.data.userId);
          sessionStorage.setItem("username", res.data.username);
          sessionStorage.setItem("email", res.data.email || "");
          sessionStorage.setItem("username", res.data.username);
          sessionStorage.setItem("email", res.data.email || "");

          let perms: string[] = [];
          if (role === "admin") {
            perms = ["movie", "revenue", "scanner"]; // ✅ admin full access
          } else {
            perms = (res.data.permissions || []).map((p: string) =>
              p.toLowerCase()
            );
          }

          sessionStorage.setItem("permissions", JSON.stringify(perms));
          sessionStorage.setItem("permissions", JSON.stringify(perms));

          toast.success(res.data.message || "Login successful");
          navigate("/dashboard", { replace: true });
          return;
        }

        toast.error(res.data.message || "Login failed");
        return;
      }

      // ✅ fallback to old password-only backend login
      const res = await axios.post(`${backend}/auth/logins`, {
        password: password.trim(),
      });

      if (res.data.success) {
        const role = (res.data.role || "admin").toLowerCase();

        sessionStorage.setItem("isLoggedIn", "true");
        sessionStorage.setItem("role", role);
        sessionStorage.setItem("isLoggedIn", "true");
        sessionStorage.setItem("role", role);

        sessionStorage.removeItem("permissions");
        sessionStorage.removeItem("permissions");

        toast.success(res.data.message);

        if (role === "admin") navigate("/dashboard", { replace: true });
        else if (role === "scanner") navigate("/scanner", { replace: true });
        else navigate("/dashboard", { replace: true });
      } else {
        toast.error(res.data.message);
      }
    } catch (err: any) {
      console.error("Login error:", err);
      toast.error(err?.response?.data?.message || "Login error");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary to-background p-4">
      <Card className="w-full max-w-md shadow-2xl border-2">
        <CardHeader className="space-y-3 text-center">
          <img
            src="/assets/logo.png"
            alt="Tamil Film Sweden Logo"
            className="h-18 md:h-18 lg:h-[110px] w-auto object-contain"
          />

          {/* <CardDescription className="text-base">For Login</CardDescription> */}
        </CardHeader>

        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            {/* ✅ Username default admin */}
            <div className="space-y-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                type="text"
                placeholder="admin"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="h-11"
              />
              {/* <p className="text-xs text-gray-500">
                Leave empty only for old admin/scanner password login
              </p> */}
            </div>

            {/* ✅ Password */}
            <div className="space-y-2 relative">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password (default admin admin)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-3 flex items-center text-gray-500 hover:text-gray-700"
                >
                  {showPassword ? (
                    <Eye className="h-5 w-5" />
                  ) : (
                    <EyeOff className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-11 bg-gradient-to-r from-primary to-red-700 hover:opacity-90 transition-opacity shadow-lg text-lg font-semibold"
            >
              Login
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
