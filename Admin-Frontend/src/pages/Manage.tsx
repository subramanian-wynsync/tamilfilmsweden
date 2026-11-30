"use client";

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Film, Eye, EyeOff, RefreshCcw } from "lucide-react";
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
import { toast } from "sonner";
import axios from "axios";
import { backend_url } from "@/config";

type Permissions = {
  movie: boolean;
  revenue: boolean;
  scanner: boolean;
};

type RegisteredUser = {
  _id?: string;
  username: string;
  email: string;
  permissions?: string[];
  role?: string;
  access?: string;
  status?: "active" | "inactive";
  createdAt?: string;
};

const Manage = () => {
  // ✅ normalize backend base (removes trailing /api if present)
  const backendBase = backend_url
   

  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [permissions, setPermissions] = useState<Permissions>({
    movie: false,
    revenue: false,
    scanner: false,
  });

  const [users, setUsers] = useState<RegisteredUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const handlePermissionChange = (key: keyof Permissions) => {
    setPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  // ✅ Fetch registered users
  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);

      // ✅ MATCHES BACKEND: /adminAuth/users
      const res = await axios.get(`${backendBase}/adminAuth/users`);

      if (res.data?.success) {
        setUsers(res.data.users || []);
      } else {
        setUsers([]);
      }
    } catch (err: any) {
      console.error("FETCH USERS ERROR =>", err);
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load registered users"
      );
    } finally {
      setLoadingUsers(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // ✅ Register new subadmin
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim() || !email.trim() || !password.trim()) {
      toast.error("All fields required");
      return;
    }

    const anyPermissionSelected = Object.values(permissions).some(Boolean);
    if (!anyPermissionSelected) {
      toast.error("Select at least one permission");
      return;
    }

    try {
      const selectedPermissions = Object.keys(permissions).filter(
        (k) => permissions[k as keyof Permissions]
      );

      // ✅ MATCHES BACKEND: /adminAuth/register
      const res = await axios.post(`${backendBase}/adminAuth/register`, {
        username,
        email,
        password,
        permissions: selectedPermissions,
      });

      toast.success(res.data.message || "Registered successfully");

      sessionStorage.setItem(
        "permissions",
        JSON.stringify(res.data.permissions || selectedPermissions)
      );

      await fetchUsers();

      setUsername("");
      setEmail("");
      setPassword("");
      setPermissions({ movie: false, revenue: false, scanner: false });
    } catch (err: any) {
      console.error("REGISTER ERROR =>", err);

      const msg =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Something went wrong";

      toast.error(msg);
    }
  };

  // ✅ Update user status active/inactive
  const updateStatus = async (id: string, status: "active" | "inactive") => {
    try {
      setUpdatingId(id);

      // ✅ MATCHES BACKEND: /adminAuth/users/:id/status
      await axios.put(`${backendBase}/adminAuth/users/id/status`, {
        status,
        id
      });

      toast.success(`Status updated to ${status}`);
      await fetchUsers();
    } catch (err: any) {
      console.error("STATUS UPDATE ERROR =>", err);
      toast.error(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update status"
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const permissionLabel = (perms?: string[]) => {
    if (!perms || perms.length === 0) return "—";
    return perms.join(", ");
  };

  const sortedUsers = useMemo(() => {
    return [...users].sort((a, b) => {
      const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return db - da;
    });
  }, [users]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-secondary to-background p-4">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* ================= LEFT SIDE (FORM) ================= */}
        <Card className="w-full shadow-2xl border-2">
          <CardHeader className="space-y-3 text-center">
            <div className="mx-auto p-3 bg-gradient-to-br from-primary to-red-700 rounded-2xl shadow-lg w-fit">
              <Film className="h-10 w-10 text-primary-foreground" />
            </div>
            <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-red-700 bg-clip-text text-transparent">
              Tamil Film Sweden
            </CardTitle>
            <CardDescription className="text-base">
              Create Manage Account
            </CardDescription>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Username</Label>
                <Input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className="h-11"
                />
              </div>

              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email"
                  className="h-11"
                />
              </div>

              <div className="space-y-2 relative">
                <Label>Password</Label>
                <Input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Set password"
                  className="h-11 pr-10"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5 mt-4" />
                  ) : (
                    <Eye className="w-5 h-5 mt-4" />
                  )}
                </button>
              </div>

              <div className="space-y-2">
                <Label>Permissions</Label>
                <div className="space-y-2 pl-1">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={permissions.movie}
                      onChange={() => handlePermissionChange("movie")}
                    />
                    Movie
                  </label>

                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={permissions.revenue}
                      onChange={() => handlePermissionChange("revenue")}
                    />
                    Revenue
                  </label>

                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={permissions.scanner}
                      onChange={() => handlePermissionChange("scanner")}
                    />
                    Scanner
                  </label>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full h-11 bg-gradient-to-r from-primary to-red-700 hover:opacity-90 transition-opacity shadow-lg text-lg font-semibold"
              >
                Register
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => navigate("/login")}
                className="w-full h-11 border-2 font-semibold"
              >
                Go to Login
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* ================= RIGHT SIDE (USERS LIST) ================= */}
        <Card className="w-full shadow-2xl border-2">
          <CardHeader className="space-y-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-red-700 bg-clip-text text-transparent">
                Registered Users
              </CardTitle>
              <Button
                type="button"
                onClick={fetchUsers}
                variant="outline"
                className="gap-2"
                disabled={loadingUsers}
              >
                <RefreshCcw className="w-4 h-4" />
                Refresh
              </Button>
            </div>
            <CardDescription>Username, Email, Status, Permissions</CardDescription>
          </CardHeader>

          <CardContent>
            {loadingUsers ? (
              <p className="text-sm text-gray-500">Loading users...</p>
            ) : sortedUsers.length === 0 ? (
              <p className="text-sm text-gray-500">No registered users yet.</p>
            ) : (
              <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
                {sortedUsers.map((u, idx) => (
                  <div
                    key={u._id || idx}
                    className="border rounded-xl p-3 bg-white shadow-sm"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                      <div>
                        <p className="text-gray-500 text-xs">Username</p>
                        <p className="font-semibold text-gray-900">{u.username}</p>
                      </div>

                      <div>
                        <p className="text-gray-500 text-xs">Email</p>
                        <p className="font-semibold text-gray-900">{u.email}</p>
                      </div>

                      <div>
                        <p className="text-gray-500 text-xs">Status</p>
                        <select
                          className="border rounded-md px-2 py-1 text-sm w-full"
                          value={u.status || "active"}
                          disabled={updatingId === u._id}
                          onChange={(e) =>
                            u._id &&
                            updateStatus(
                              u._id,
                              e.target.value as "active" | "inactive"
                            )
                          }
                        >
                          <option value="active">Active</option>
                          <option value="inactive">Inactive</option>
                        </select>
                      </div>

                      <div>
                        <p className="text-gray-500 text-xs">Permissions</p>
                        <p className="font-semibold text-gray-900">
                          {permissionLabel(u.permissions)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Manage;