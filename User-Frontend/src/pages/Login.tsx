"use client";

import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "@/hooks/use-toast";
import { Eye, EyeOff, Mail } from "lucide-react";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../firebaseConfig";
import { backend_url } from "@/config";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

const LoginRegister: React.FC = () => {
  const navigate = useNavigate();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [phone, setPhone] = useState("");

  const backendEmailURL = `${backend_url}/api/authemail`;
  const backendGoogleURL = `${backend_url}/api/account/google-login`;

  // ✅ Common function to send OTP and redirect
 const initiateOTPVerification = async (
  email: string,
  userData: any,
  authMethod: 'email' | 'google'
) => {
  try {
    const otpRes = await axios.post(`${backend_url}/otp/send-otp`, { 
      email,
      phone, // ✅ ADD THIS
      authMethod
    });

    if (otpRes.data.success) {
      sessionStorage.setItem("pendingEmail", email);
      sessionStorage.setItem("pendingPhone", phone); // ✅ STORE
      sessionStorage.setItem("pendingUserData", JSON.stringify(userData));
      sessionStorage.setItem("pendingAuthMethod", authMethod);

      if (userData.tempToken) {
        sessionStorage.setItem("tempToken", userData.tempToken);
      }

      navigate("/verifyotp", { replace: true });
    }
  } catch (err) {
    console.error(err);
  }
};

  // ✅ Email/Password Login & Register
 // ✅ Email/Password Login & Register - UPDATED
const handleAuth = async (e: React.FormEvent) => {
  e.preventDefault();
  setIsLoading(true);

  if (!email || !password) {
    toast({
      variant: "destructive",
      title: "Missing fields",
      description: "Please fill in all fields",
    });
    setIsLoading(false);
    return;
  }

  if (isRegister && !fullName) {
    toast({
      variant: "destructive",
      title: "Missing name",
      description: "Please enter your full name",
    });
    setIsLoading(false);
    return;
  }

  try {
    let res;

    if (isRegister) {
      res = await axios.post(`${backendEmailURL}/email-register`, {
        fullName: fullName,
        email,
        password,
        phone,
      });
    } else {
      res = await axios.post(`${backendEmailURL}/email-login`, {
        email,
        password,
      });
    }

    if (res.data.success) {
      // ✅ CHECK IF OTP IS REQUIRED
      if (res.data.requiresOTP) {
        // New or unverified user - send OTP
        await initiateOTPVerification(
          email, 
          res.data.user, 
          'email'
        );
      } else {
        // ✅ Verified user - login directly
        sessionStorage.setItem("user", JSON.stringify(res.data.user));
        sessionStorage.setItem("jwt", res.data.token);
        sessionStorage.setItem("isEmailLoggedIn", "true");
        
        toast({
          title: "Login Successful",
          description: "Welcome back!",
        });
        
        window.dispatchEvent(new Event("userChange"));
        navigate("/", { replace: true });
      }
      setIsLoading(false);
    } else {
      toast({
        variant: "destructive",
        title: "Authentication failed",
        description: res.data.message,
      });
      setIsLoading(false);
    }
  } catch (err: any) {
    console.error("❌ Auth error:", err);
    toast({
      variant: "destructive",
      title: "Error",
      description: err.response?.data?.message || "Something went wrong",
    });
    setIsLoading(false);
  }
};

// ✅ Google Login - UPDATED
const handleGoogleLogin = async () => {
  setGoogleLoading(true);
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const googleUser = result.user;
    const token = await googleUser.getIdToken();

    const res = await axios.post(backendGoogleURL, { token });

    if (res.data.success) {
      // ✅ CHECK IF OTP IS REQUIRED
      if (res.data.requiresOTP) {
        // New or unverified user - send OTP
        await initiateOTPVerification(
          googleUser.email || res.data.account.email,
          {
            ...res.data.account,
            tempToken: res.data.token,
          },
          'google'
        );
      } else {
        // ✅ Verified user - login directly
        sessionStorage.setItem("jwt", res.data.token);
        sessionStorage.setItem("user", JSON.stringify(res.data.account));
        
        toast({
          title: "Login Successful",
          description: "Welcome back!",
        });
        
        window.dispatchEvent(new Event("userChange"));
        navigate("/", { replace: true });
      }
      setGoogleLoading(false);
    } else {
      toast({
        variant: "destructive",
        title: "Google login failed",
        description: res.data.message || "Unable to login with Google",
      });
      setGoogleLoading(false);
    }
  } catch (err: any) {
    console.error("❌ Google login error:", err);
    toast({
      variant: "destructive",
      title: "Google login failed",
      description: err.response?.data?.message || "Google login failed",
    });
    setGoogleLoading(false);
  }
};

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#f3f4f6] p-4">
      <Card className="w-full max-w-md border border-gray-200 shadow-xl bg-white rounded-2xl">
        <CardHeader className="text-center">
          <img
            src="/assets/logo.png"
            alt="Tamil Film Sweden Logo"
            className="h-18 md:h-18 lg:h-[130px] w-auto object-contain"
          />
        </CardHeader>

        <CardContent className="pb-8">
          <form onSubmit={handleAuth} className="space-y-4">
            {isRegister && (
              <div>
                <Label className="text-gray-900">Full Name</Label>
                <Input
                  type="text"
                  placeholder="Enter your name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="bg-white text-gray-900 border border-gray-200 h-12 rounded-xl focus-visible:ring-red-500"
                  required
                />
              </div>
            )}

            <div>
              <Label className="text-gray-900">Email</Label>
              <div className="relative">
                <Input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white text-gray-900 border border-gray-200 h-12 rounded-xl pr-10 focus-visible:ring-red-500"
                  required
                />
                <Mail className="absolute right-3 top-3.5 text-gray-400 h-5 w-5" />
              </div>
            </div>

            <div>
              <Label className="text-gray-900">Password</Label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white text-gray-900 border border-gray-200 h-12 rounded-xl pr-10 focus-visible:ring-red-500"
                  required
                  minLength={1}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-gray-400"
                >
                  {showPassword ? (
                    <EyeOff className="w-5 h-5" />
                  ) : (
                    <Eye className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>
{isRegister && (
  <div>
    <Label className="text-gray-900">Phone Number</Label>
    <Input
      type="tel"
      placeholder="Enter your phone number"
      value={phone}
      onChange={(e) => setPhone(e.target.value)}
      className="bg-white text-gray-900 border border-gray-200 h-12 rounded-xl focus-visible:ring-red-500"
      required
    />
  </div>
)}
            
            {!isRegister && (
              <p
                className="mt-2 text-right text-sm text-gray-500 cursor-pointer hover:text-red-600"
                onClick={() => navigate("/forgot-password")}
              >
                Forgot Password?
              </p>
            )}

            <Button
              type="submit"
              className="w-full h-12 bg-gradient-to-r from-red-500 to-red-700 text-white font-semibold rounded-xl shadow-md hover:opacity-95 transition disabled:opacity-50"
              disabled={isLoading}
            >
              {isLoading ? "Processing..." : (isRegister ? "Register" : "Login")}
            </Button>

 <p className="mt-5 text-center text-sm text-gray-600">
              {isRegister
                ? "Already have an account?"
                : "Don't have an account?"}{" "}
              <span
                className="text-red-600 cursor-pointer font-semibold text-bold text-base underline"
                onClick={() => setIsRegister(!isRegister)}
              >
                {isRegister ? "Login" : "Register"}
              </span>
            </p>

            <div className="flex items-center my-4">
              <div className="flex-1 h-px bg-gray-200" />
              <span className="px-2 text-gray-400 text-sm">or</span>
              <div className="flex-1 h-px bg-gray-200" />
            </div>

            <Button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading}
              className="w-full h-12 bg-white text-gray-800 hover:bg-gray-50 shadow border border-gray-200 flex items-center justify-center gap-2 font-semibold rounded-xl disabled:opacity-50"
            >
              <img
                src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                alt="Google"
                className="w-5 h-5"
              />
              {googleLoading ? "Processing..." : (isRegister ? "Sign up with Google" : "Sign in with Google")}
            </Button>

           
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default LoginRegister;