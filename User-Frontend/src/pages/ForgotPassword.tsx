// pages/ForgotPassword.tsx
"use client";
import React, { useState } from "react";
import axios from "axios";
import { toast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { backend_url } from "@/config";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return toast({ variant: "destructive", title: "Enter email" });

    try {
      setLoading(true);
      const res = await axios.post(`${backend_url}/auth/forgot-password`, { email });
      toast({ title: "Success", description: res.data.message });
      setEmail("");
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
          <CardTitle className="text-3xl font-bold text-red-600">Forgot Password</CardTitle>
          <CardDescription className="text-gray-500">Enter your email to receive reset link</CardDescription>
        </CardHeader>
        <CardContent className="pt-4 pb-8">
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <Label>Email</Label>
              <Input type="email" placeholder="Enter email" value={email} onChange={e => setEmail(e.target.value)} />
            </div>
            <Button type="submit" className="w-full h-12 bg-gradient-to-r from-red-500 to-red-700">
              {loading ? "Sending..." : "Send Reset Link"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default ForgotPassword;
