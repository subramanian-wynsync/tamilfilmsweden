"use client";

import { useState, useEffect } from "react";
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

const REGISTER_FLAG_KEY = "tfs_has_registered";

const Login = () => {
  const backend = backend_url;
  const navigate = useNavigate();

  // ✅ Start in REGISTER mode first
  const [isLogin, setIsLogin] = useState(true);

  // ✅ Track if already registered (on this device)
  const [hasRegistered, setHasRegistered] = useState(false);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [collectorType, setCollectorType] = useState("video speed");

  const [showPassword, setShowPassword] = useState(false);

  const [collectorOptions, setCollectorOptions] = useState<
    { _id: string; name: string; description?: string }[]
  >([]);
  const [selectedCollector, setSelectedCollector] = useState("");

  // ✅ On load: if registered already, allow login view
  useEffect(() => {
    const flag = sessionStorage.getItem(REGISTER_FLAG_KEY);
    if (flag === "true") {
      setHasRegistered(true);
      setIsLogin(true); // user can login now
    }
  }, []);

  // ✅ Fetch collector options when "Others" clicked
  useEffect(() => {
    if (!isLogin && collectorType === "others") {
      axios
        .get(`${backend}/collectors/getcollectors`)
        .then((res) => {
          const list = res.data.collectors || [];
          setCollectorOptions(list);
          if (list.length > 0) setSelectedCollector(list[0].name);
        })
        .catch(() => toast.error("Failed to load collector options"));
    }
  }, [collectorType, isLogin, backend]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // ✅ Common validation
    if (!email || !password) {
      toast.error("Please fill all fields");
      return;
    }

    try {
      if (isLogin) {
        // ✅ Direct login without register check
        const res = await axios.post(`${backend}/auth/scanner/login`, {
          email,
          password,
        });

        toast.success(res.data.message || "Login successful");

        sessionStorage.setItem("loggedIn", "true");
        sessionStorage.setItem("id", res.data.userId);
        sessionStorage.setItem("name", res.data.name);

        sessionStorage.setItem("email", res.data.email);

        sessionStorage.setItem(
          "collectorType",
          res.data.collectorType || collectorType
        );
        sessionStorage.setItem("access", res.data.access);

        navigate("/dashboard");
      } else {
        // ✅ Register flow
        if (!username || !email || !password || !phone || !address) {
          toast.error("Please fill all fields");
          return;
        }

        const finalCollectorType =
          collectorType === "others" ? selectedCollector : collectorType;

        const res = await axios.post(`${backend}/auth/scanner/register`, {
          username,
          email,
          password,
          phone,
          address,
          collectorType: finalCollectorType,
        });

        toast.success(res.data.message || "Registered successfully");

        // optional: automatically switch to login
        setIsLogin(true);
        setPhone("");
        setEmail("");
        setAddress("");
      }
    } catch (err: any) {
      console.error(err);
      toast.error(err.response?.data?.message || "Something went wrong");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-secondary to-background p-4">
      <Card className="w-full max-w-md shadow-2xl border-2">
        <CardHeader className="space-y-3 text-center">
          <img
            src="/assets/logo.png"
            alt="Tamil Film Sweden Logo"
            className="h-18 md:h-18 lg:h-[130px] w-auto object-contain"
          />
          <CardDescription className="text-base">
            {isLogin ? "Admin Panel Login" : "Create an Account"}
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* ✅ Email Field */}
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="h-11"
              />
            </div>

            <div className="space-y-2 relative">
              <Label>Password</Label>
              <Input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={isLogin ? "Enter your password" : "Set a password"}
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
            {isLogin && (
              <p
                className="text-sm text-blue-600 hover:underline mt-1 cursor-pointer"
                onClick={() => navigate("/forgot-password")}
              >
                Forgot Password?
              </p>
            )}

            {!isLogin && (
              <>
                <div className="space-y-2">
                  <Label>Name</Label>
                  <Input
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Enter your name"
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Phone Number</Label>
                  <Input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Enter your phone number"
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Address</Label>
                  <Input
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Enter your address"
                    className="h-11"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Ticket Collector</Label>
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      onClick={() => setCollectorType("video speed")}
                      className={`w-1/2 h-11 ${
                        collectorType === "video speed"
                          ? "bg-primary text-white"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      Video Speed
                    </Button>
                    <Button
                      type="button"
                      onClick={() => setCollectorType("others")}
                      className={`w-1/2 h-11 ${
                        collectorType === "others"
                          ? "bg-primary text-white"
                          : "bg-muted text-foreground"
                      }`}
                    >
                      Others
                    </Button>
                  </div>
                </div>

                {collectorType === "others" && (
                  <div className="space-y-2 mt-2">
                    <Label>Select Collector Type</Label>
                    <div className="grid grid-cols-2 gap-2">
                      {collectorOptions.length > 0 ? (
                        collectorOptions.map((collector) => (
                          <Button
                            key={collector._id}
                            type="button"
                            onClick={() => {
                              setSelectedCollector(collector.name);
                              toast.success(
                                `Selected collector: ${collector.name}`
                              );
                            }}
                            className={`h-10 ${
                              selectedCollector === collector.name
                                ? "bg-primary text-white border border-primary"
                                : "bg-muted text-foreground"
                            }`}
                          >
                            {collector.name}
                          </Button>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground italic">
                          Loading options...
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}

            <Button
              type="submit"
              className="w-full h-11 bg-gradient-to-r from-primary to-red-700 hover:opacity-90 transition-opacity shadow-lg text-lg font-semibold"
            >
              {isLogin ? "Login" : "Register"}
            </Button>

            {/* ✅ Toggle footer updated */}
            <div className="text-center pt-3">
              {isLogin ? (
                <p className="text-sm">
                  Want to create a new account?{" "}
                  <span
                    className="text-primary font-semibold cursor-pointer"
                    onClick={() => setIsLogin(false)}
                  >
                    Register
                  </span>
                </p>
              ) : (
                <p className="text-sm">
                  Already registered?{" "}
                  <span
                    className={`font-semibold cursor-pointer ${
                      hasRegistered
                        ? "text-primary"
                        : "text-gray-400 cursor-not-allowed"
                    }`}
                    onClick={() => {
                      setIsLogin(true);
                    }}
                  >
                    Login
                  </span>
                </p>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;
