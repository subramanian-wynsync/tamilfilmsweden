"use client";

import { useState } from "react";
import { useNavigate } from "react-router-dom";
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
import { toast } from "sonner";
import axios from "axios";
import { backend_url } from "@/config";

const PasswordSection = () => {
  const backend = backend_url
  const navigate = useNavigate();

  // ✅ default admin username
  const [username, setUsername] = useState(
    sessionStorage.getItem("username") ||
      sessionStorage.getItem("username") ||
      "admin"
  );

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!username.trim() || !oldPassword.trim() || !newPassword.trim()) {
      toast.error("All fields required");
      return;
    }

    try {
      const res = await axios.put(`${backend}/adminAuth/change-password`, {
        username: username.trim(),
        oldPassword: oldPassword.trim(),
        newPassword: newPassword.trim(),
      });

      if (res.data.success) {
        toast.success(res.data.message || "Password changed!");

        // ✅ logout and go login
        sessionStorage.clear();
        sessionStorage.removeItem("isLoggedIn");
        sessionStorage.removeItem("role");
        sessionStorage.removeItem("permissions");

        navigate("/", { replace: true });
        return;
      }

      toast.error(res.data.message || "Failed to change password");
    } catch (err: any) {
      console.error("CHANGE PASSWORD ERROR =>", err);
      toast.error(err?.response?.data?.message || "Something went wrong");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary to-background p-4">
      <Card className="w-full max-w-md shadow-2xl border-2">
        <CardHeader className="space-y-3 text-center">
          <div className="mx-auto p-3 bg-gradient-to-br from-primary to-red-700 rounded-2xl shadow-lg w-fit">
            <Film className="h-10 w-10 text-primary-foreground" />
          </div>
          <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-red-700 bg-clip-text text-transparent">
            Change Password
          </CardTitle>
          <CardDescription className="text-base">
            Admin / Agency Password Update
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleChangePassword} className="space-y-4">
            {/* ✅ USERNAME default admin */}
            <div className="space-y-2">
              <Label>Username</Label>
              <Input
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="h-11"
              />
            </div>

            {/* ✅ OLD PASSWORD */}
            <div className="space-y-2 relative">
              <Label>Old Password</Label>
              <Input
                type={showOld ? "text" : "password"}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Enter old password"
                className="h-11 pr-10"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                onClick={() => setShowOld(!showOld)}
              >
                {showOld ? (
                  <EyeOff className="w-5 h-5 mt-4" />
                ) : (
                  <Eye className="w-5 h-5 mt-4" />
                )}
              </button>
            </div>

            {/* ✅ NEW PASSWORD */}
            <div className="space-y-2 relative">
              <Label>New Password</Label>
              <Input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="h-11 pr-10"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                onClick={() => setShowNew(!showNew)}
              >
                {showNew ? (
                  <EyeOff className="w-5 h-5 mt-4" />
                ) : (
                  <Eye className="w-5 h-5 mt-4" />
                )}
              </button>
            </div>

            <Button
              type="submit"
              className="w-full h-11 bg-gradient-to-r from-primary to-red-700 hover:opacity-90 transition-opacity shadow-lg text-lg font-semibold"
            >
              Change Password
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default PasswordSection;
