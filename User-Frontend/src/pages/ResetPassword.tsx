"use client";
import React, { useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Eye, EyeOff } from "lucide-react";
import { backend_url } from "@/config";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const navigate = useNavigate();

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newPassword || !confirmPassword) {
      return toast({ variant: "destructive", title: "Enter both passwords" });
    }
    if (newPassword !== confirmPassword) {
      return toast({ variant: "destructive", title: "Passwords do not match" });
    }

    try {
      setLoading(true);
      const res = await axios.post(`${backend_url}/auth/reset-password`, {
        token,
        newPassword,
      });
      toast({ title: "Success", description: res.data.message });
      navigate("/login");
    } catch (err: any) {
      toast({ variant: "destructive", title: "Error", description: err.response?.data?.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#f3f4f6] p-4">
      <Card className="w-full max-w-md border border-gray-200 shadow-xl bg-white rounded-2xl">
        <CardHeader className="text-center space-y-2 pt-8">
          <CardTitle className="text-3xl font-bold text-red-600">Reset Password</CardTitle>
          <CardDescription className="text-gray-500">Enter your new password</CardDescription>
        </CardHeader>
        <CardContent className="pt-4 pb-8">
          <form onSubmit={handleReset} className="space-y-4">
            {/* New Password */}
            <div className="relative">
              <Label>New Password</Label>
              <Input
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="pr-10"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                onClick={() => setShowNew(!showNew)}
              >
                {showNew ? <EyeOff className="w-5 h-5 mt-6" /> : <Eye className="w-5 h-5 mt-6" />}
              </button>
            </div>

            {/* Confirm Password */}
            <div className="relative">
              <Label>Confirm Password</Label>
              <Input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Confirm password"
                className="pr-10"
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                onClick={() => setShowConfirm(!showConfirm)}
              >
                {showConfirm ? <EyeOff className="w-5 h-5 mt-6" /> : <Eye className="w-5 h-5 mt-6" />}
              </button>
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-gradient-to-r from-red-500 to-red-700"
              disabled={loading}
            >
              {loading ? "Updating..." : "Reset Password"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ResetPassword;
