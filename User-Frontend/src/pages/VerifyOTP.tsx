// // "use client";

// // import React, { useState, FormEvent, useEffect } from "react";
// // import { useNavigate } from "react-router-dom";
// // import axios from "axios";
// // import { toast } from "@/hooks/use-toast";
// // import { backend_url } from "@/config";
// // import { Input } from "@/components/ui/input";
// // import { Button } from "@/components/ui/button";
// // import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// // const VerifyOTP: React.FC = () => {
// //   const [otp, setOtp] = useState<string>("");
// //   const [isLoading, setIsLoading] = useState(false);
// //   const [resendLoading, setResendLoading] = useState(false);
// //   const [timer, setTimer] = useState(120);
// //   const [canResend, setCanResend] = useState(false);
// //   const navigate = useNavigate();
  
// //   // Get data from session storage
// //   const email = sessionStorage.getItem("pendingEmail");
// //   const pendingUserData = sessionStorage.getItem("pendingUserData");
// //   const authMethod = sessionStorage.getItem("pendingAuthMethod");
// //   const tempToken = sessionStorage.getItem("tempToken");

// //   // Timer for resend OTP
// //   useEffect(() => {
// //     if (!canResend && timer > 0) {
// //       const countdown = setTimeout(() => setTimer(timer - 1), 1000);
// //       return () => clearTimeout(countdown);
// //     } else if (timer === 0) {
// //       setCanResend(true);
// //     }
// //   }, [timer, canResend]);

// //   // Auto-resend OTP on component mount
// //   useEffect(() => {
// //     if (email) {
// //       handleResendOTP();
// //     }
// //   }, []);

// //   const handleVerify = async (e: FormEvent) => {
// //     e.preventDefault();
// //     setIsLoading(true);

// //     if (!email || !otp) {
// //       toast({
// //         variant: "destructive",
// //         title: "Missing fields",
// //         description: "Please enter your OTP",
// //       });
// //       setIsLoading(false);
// //       return;
// //     }

// //     if (otp.length !== 6) {
// //       toast({
// //         variant: "destructive",
// //         title: "Invalid OTP",
// //         description: "Please enter a 6-digit code",
// //       });
// //       setIsLoading(false);
// //       return;
// //     }

// //     try {
// //       // Verify OTP
// //       const verifyRes = await axios.post(`${backend_url}/otp/verify-otp`, {
// //         email,
// //         otp,
// //         authMethod: authMethod || 'email'
// //       });

// //       if (verifyRes.data.success) {
// //         toast({
// //           title: "OTP Verified ✅",
// //           description: "Authentication successful!",
// //         });

// //         // Clear pending data
// //         sessionStorage.removeItem("pendingEmail");
// //         sessionStorage.removeItem("pendingUserData");
// //         sessionStorage.removeItem("pendingAuthMethod");
// //         sessionStorage.removeItem("tempToken");

// //         // Different handling based on auth method
// //         if (authMethod === 'google' && tempToken) {
// //           // For Google auth, use the temp token we stored earlier
// //           sessionStorage.setItem("jwt", tempToken);
          
// //           if (pendingUserData) {
// //             const userData = JSON.parse(pendingUserData);
// //             sessionStorage.setItem("user", JSON.stringify(userData));
// //           }
// //         } else {
// //           // For email auth, use data from OTP verification response
// //           if (verifyRes.data.user) {
// //             sessionStorage.setItem("user", JSON.stringify(verifyRes.data.user));
// //           }
// //           if (verifyRes.data.token) {
// //             sessionStorage.setItem("jwt", verifyRes.data.token);
// //           }
// //         }

// //         // Trigger user change event
// //         window.dispatchEvent(new Event("userChange"));

// //         // Redirect to main page
// //         navigate("/", { replace: true });
// //       } else {
// //         toast({
// //           variant: "destructive",
// //           title: "Invalid OTP",
// //           description: verifyRes.data.message || "Please try again",
// //         });
// //       }
// //     } catch (err: any) {
// //       console.error("❌ OTP verification error:", err);
// //       toast({
// //         variant: "destructive",
// //         title: "Error",
// //         description: err.response?.data?.message || "Something went wrong",
// //       });
// //     } finally {
// //       setIsLoading(false);
// //     }
// //   };

// //   const handleResendOTP = async () => {
// //     if (!email) {
// //       toast({
// //         variant: "destructive",
// //         title: "Error",
// //         description: "Email not found. Please try logging in again.",
// //       });
// //       return;
// //     }

// //     if (!canResend) {
// //       toast({
// //         title: "Please wait",
// //         description: `You can resend OTP in ${timer} seconds`,
// //       });
// //       return;
// //     }

// //     setResendLoading(true);
// //     try {
// //       const res = await axios.post(`${backend_url}/otp/send-otp`, { 
// //         email,
// //         authMethod: authMethod || 'email'
// //       });
      
// //       if (res.data.success) {
// //         toast({
// //           title: "OTP Resent",
// //           description: "A new verification code has been sent to your email",
// //         });
        
// //         // Reset timer
// //         setTimer(120);
// //         setCanResend(false);
// //       }
// //     } catch (err: any) {
// //       console.error("❌ Resend OTP error:", err);
// //       toast({
// //         variant: "destructive",
// //         title: "Error",
// //         description: err.response?.data?.message || "Failed to resend OTP",
// //       });
// //     } finally {
// //       setResendLoading(false);
// //     }
// //   };

// //   const handleGoBack = () => {
// //     // Clear all pending data
// //     sessionStorage.removeItem("pendingEmail");
// //     sessionStorage.removeItem("pendingUserData");
// //     sessionStorage.removeItem("pendingAuthMethod");
// //     sessionStorage.removeItem("tempToken");
    
// //     navigate(-1);
// //   };

// //   // If no email is found, redirect to login
// //   useEffect(() => {
// //     if (!email) {
// //       toast({
// //         variant: "destructive",
// //         title: "Session expired",
// //         description: "Please log in again",
// //       });
// //       navigate("/login", { replace: true });
// //     }
// //   }, [email, navigate]);

// //   return (
// //     <div className="flex items-center justify-center min-h-screen bg-[#f3f4f6] p-4">
// //       <Card className="w-full max-w-md border border-gray-200 shadow-xl bg-white rounded-2xl">
// //         <CardHeader className="text-center">
// //           <CardTitle className="text-2xl font-semibold text-gray-900">
// //             Verify Your Email
// //           </CardTitle>
// //           <p className="text-sm text-gray-600 mt-2">
// //             We've sent a 6-digit verification code to
// //           </p>
// //           <p className="text-sm font-medium text-gray-900">{email}</p>
// //         </CardHeader>
        
// //         <CardContent>
// //           <form onSubmit={handleVerify} className="space-y-6">
// //             <div className="space-y-2">
// //               <label className="text-sm font-medium text-gray-700">
// //                 Enter Verification Code
// //               </label>
// //               <Input
// //                 type="text"
// //                 placeholder="Enter 6-digit code"
// //                 value={otp}
// //                 onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
// //                 className="h-12 text-center text-2xl font-bold tracking-[0.5em] border border-gray-300 rounded-xl focus-visible:ring-2 focus-visible:ring-red-500"
// //                 maxLength={6}
// //                 pattern="\d{6}"
// //                 required
// //                 autoFocus
// //               />
// //             </div>

// //             <Button
// //               type="submit"
// //               className="w-full h-12 bg-gradient-to-r from-red-500 to-red-700 text-white font-semibold rounded-xl shadow-md hover:opacity-95 transition disabled:opacity-50"
// //               disabled={isLoading || otp.length !== 6}
// //             >
// //               {isLoading ? "Verifying..." : "Verify & Continue"}
// //             </Button>

// //             <div className="text-center space-y-4">
// //               <p className="text-sm text-gray-600">
// //                 Didn't receive the code?{" "}
// //                 {canResend ? (
// //                   <button
// //                     onClick={handleResendOTP}
// //                     disabled={resendLoading}
// //                     className="text-red-600 font-semibold hover:text-red-700 disabled:opacity-50"
// //                   >
// //                     {resendLoading ? "Sending..." : "Resend OTP"}
// //                   </button>
// //                 ) : (
// //                   <span className="text-gray-500">
// //                     Resend OTP in {timer}s
// //                   </span>
// //                 )}
// //               </p>
              
              

// //               <Button
// //                 type="button"
// //                 variant="outline"
// //                 onClick={handleGoBack}
// //                 className="w-full h-10 text-gray-600 border-gray-300 hover:bg-gray-50"
// //               >
// //                 Use Different Email
// //               </Button>
// //             </div>
// //           </form>
// //         </CardContent>
// //       </Card>
// //     </div>
// //   );
// // };

// // export default VerifyOTP;

// "use client";

// import React, { useState, FormEvent, useEffect } from "react";
// import { useNavigate } from "react-router-dom";
// import axios from "axios";
// import { toast } from "@/hooks/use-toast";
// import { backend_url } from "@/config";
// import { Input } from "@/components/ui/input";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// const VerifyOTP: React.FC = () => {
//   const [otp, setOtp] = useState<string>("");
//   const [isLoading, setIsLoading] = useState(false);
//   const [resendLoading, setResendLoading] = useState(false);
//   const [timer, setTimer] = useState(120);
//   const [canResend, setCanResend] = useState(false);
//   const navigate = useNavigate();
  
//   // Get data from session storage
//   const email = sessionStorage.getItem("pendingEmail");
//   const pendingUserData = sessionStorage.getItem("pendingUserData");
//   const authMethod = sessionStorage.getItem("pendingAuthMethod");
//   const tempToken = sessionStorage.getItem("tempToken");

//   // Timer for resend OTP
//   useEffect(() => {
//     if (!canResend && timer > 0) {
//       const countdown = setTimeout(() => setTimer(timer - 1), 1000);
//       return () => clearTimeout(countdown);
//     } else if (timer === 0) {
//       setCanResend(true);
//     }
//   }, [timer, canResend]);

//   // Auto-resend OTP on component mount
//   useEffect(() => {
//     if (email && authMethod !== 'google') {
//       handleResendOTP();
//     }
//   }, []);

//   const handleVerify = async (e: FormEvent) => {
//     e.preventDefault();
//     setIsLoading(true);

//     if (!email || !otp) {
//       toast({
//         variant: "destructive",
//         title: "Missing fields",
//         description: "Please enter your OTP",
//       });
//       setIsLoading(false);
//       return;
//     }

//     if (otp.length !== 6) {
//       toast({
//         variant: "destructive",
//         title: "Invalid OTP",
//         description: "Please enter a 6-digit code",
//       });
//       setIsLoading(false);
//       return;
//     }

//     try {
//       // Verify OTP
//       const verifyRes = await axios.post(`${backend_url}/otp/verify-otp`, {
//         email,
//         otp,
//         authMethod: authMethod || 'email'
//       });

//       if (verifyRes.data.success) {
//         toast({
//           title: "OTP Verified ✅",
//           description: "Authentication successful!",
//         });

//         // Handle based on auth method
//         if (authMethod === 'google') {
//           // For Google auth, store token and user data
//           if (tempToken) {
//             sessionStorage.setItem("jwt", tempToken);
//           }
//           if (pendingUserData) {
//             const userData = JSON.parse(pendingUserData);
//             sessionStorage.setItem("user", JSON.stringify(userData));
//           }
//         } else {
//           // For email auth - ONLY store user data, NO token needed
//           if (verifyRes.data.user) {
//             sessionStorage.setItem("user", JSON.stringify(verifyRes.data.user));
//           } else if (pendingUserData) {
//             const userData = JSON.parse(pendingUserData);
//             sessionStorage.setItem("user", JSON.stringify(userData));
//           }
          
//           // Clear any existing token for email users
//           sessionStorage.removeItem("jwt");
          
//           // Set a flag to indicate email-only login
//           sessionStorage.setItem("isEmailLoggedIn", "true");
//         }

//         // Clear pending data
//         sessionStorage.removeItem("pendingEmail");
//         sessionStorage.removeItem("pendingUserData");
//         sessionStorage.removeItem("pendingAuthMethod");
//         sessionStorage.removeItem("tempToken");

//         // Verify data was stored correctly
//         const storedUser = sessionStorage.getItem("user");
//         console.log("Stored user:", storedUser ? "Yes" : "No");
        
//         if (!storedUser) {
//           console.error("No user data stored after verification");
//         }

//         // Trigger user change event
//         window.dispatchEvent(new Event("userChange"));

//         // Redirect to main page
//         navigate("/", { replace: true });
//       } else {
//         toast({
//           variant: "destructive",
//           title: "Invalid OTP",
//           description: verifyRes.data.message || "Please try again",
//         });
//       }
//     } catch (err: any) {
//       console.error("❌ OTP verification error:", err);
//       toast({
//         variant: "destructive",
//         title: "Error",
//         description: err.response?.data?.message || "Something went wrong",
//       });
//     } finally {
//       setIsLoading(false);
//     }
//   };

//   const handleResendOTP = async () => {
//     if (!email) {
//       toast({
//         variant: "destructive",
//         title: "Error",
//         description: "Email not found. Please try logging in again.",
//       });
//       navigate("/login");
//       return;
//     }

//     if (!canResend) {
//       toast({
//         title: "Please wait",
//         description: `You can resend OTP in ${timer} seconds`,
//       });
//       return;
//     }

//     setResendLoading(true);
//     try {
//       const res = await axios.post(`${backend_url}/otp/send-otp`, { 
//         email,
//         authMethod: authMethod || 'email'
//       });
      
//       if (res.data.success) {
//         toast({
//           title: "OTP Resent",
//           description: "A new verification code has been sent to your email",
//         });
        
//         // Reset timer
//         setTimer(120);
//         setCanResend(false);
//       }
//     } catch (err: any) {
//       console.error("❌ Resend OTP error:", err);
//       toast({
//         variant: "destructive",
//         title: "Error",
//         description: err.response?.data?.message || "Failed to resend OTP",
//       });
//     } finally {
//       setResendLoading(false);
//     }
//   };

//   const handleGoBack = () => {
//     // Clear all pending data
//     sessionStorage.removeItem("pendingEmail");
//     sessionStorage.removeItem("pendingUserData");
//     sessionStorage.removeItem("pendingAuthMethod");
//     sessionStorage.removeItem("tempToken");
    
//     navigate("/login");
//   };

//   // If no email is found, redirect to login
//   useEffect(() => {
//     if (!email) {
//       toast({
//         variant: "destructive",
//         title: "Session expired",
//         description: "Please log in again",
//       });
//       navigate("/login", { replace: true });
//     }
//   }, [email, navigate]);

//   return (
//     <div className="flex items-center justify-center min-h-screen bg-[#f3f4f6] p-4">
//       <Card className="w-full max-w-md border border-gray-200 shadow-xl bg-white rounded-2xl">
//         <CardHeader className="text-center">
//           <CardTitle className="text-2xl font-semibold text-gray-900">
//             Verify Your Email
//           </CardTitle>
//           <p className="text-sm text-gray-600 mt-2">
//             We've sent a 6-digit verification code to
//           </p>
//           <p className="text-sm font-medium text-gray-900">{email}</p>
//         </CardHeader>
        
//         <CardContent>
//           <form onSubmit={handleVerify} className="space-y-6">
//             <div className="space-y-2">
//               <label className="text-sm font-medium text-gray-700">
//                 Enter Verification Code
//               </label>
//               <Input
//                 type="text"
//                 placeholder="Enter 6-digit code"
//                 value={otp}
//                 onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
//                 className="h-12 text-center text-2xl font-bold tracking-[0.5em] border border-gray-300 rounded-xl focus-visible:ring-2 focus-visible:ring-red-500"
//                 maxLength={6}
//                 pattern="\d{6}"
//                 required
//                 autoFocus
//               />
//             </div>

//             <Button
//               type="submit"
//               className="w-full h-12 bg-gradient-to-r from-red-500 to-red-700 text-white font-semibold rounded-xl shadow-md hover:opacity-95 transition disabled:opacity-50"
//               disabled={isLoading || otp.length !== 6}
//             >
//               {isLoading ? "Verifying..." : "Verify & Continue"}
//             </Button>

//             <div className="text-center space-y-4">
//               <p className="text-sm text-gray-600">
//                 Didn't receive the code?{" "}
//                 {canResend ? (
//                   <button
//                     onClick={handleResendOTP}
//                     disabled={resendLoading}
//                     className="text-red-600 font-semibold hover:text-red-700 disabled:opacity-50"
//                   >
//                     {resendLoading ? "Sending..." : "Resend OTP"}
//                   </button>
//                 ) : (
//                   <span className="text-gray-500">
//                     Resend OTP in {timer}s
//                   </span>
//                 )}
//               </p>
              
//               <Button
//                 type="button"
//                 variant="outline"
//                 onClick={handleGoBack}
//                 className="w-full h-10 text-gray-600 border-gray-300 hover:bg-gray-50"
//               >
//                 Use Different Email
//               </Button>
//             </div>
//           </form>
//         </CardContent>
//       </Card>
//     </div>
//   );
// };

// export default VerifyOTP;

"use client";

import React, { useState, FormEvent, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "@/hooks/use-toast";
import { backend_url } from "@/config";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const VerifyOTP: React.FC = () => {
  const [otp, setOtp] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [timer, setTimer] = useState(120);
  const [canResend, setCanResend] = useState(false);
  const navigate = useNavigate();
  
  // Get data from session storage
  const email = sessionStorage.getItem("pendingEmail");
  const pendingUserData = sessionStorage.getItem("pendingUserData");
  const authMethod = sessionStorage.getItem("pendingAuthMethod");
  const tempToken = sessionStorage.getItem("tempToken");

  // Timer for resend OTP
  useEffect(() => {
    if (!canResend && timer > 0) {
      const countdown = setTimeout(() => setTimer(timer - 1), 1000);
      return () => clearTimeout(countdown);
    } else if (timer === 0) {
      setCanResend(true);
    }
  }, [timer, canResend]);

  // Auto-resend OTP on component mount
  useEffect(() => {
    if (email && authMethod !== 'google') {
      handleResendOTP();
    }
  }, []);

  const handleVerify = async (e: FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    if (!email || !otp) {
      toast({
        variant: "destructive",
        title: "Missing fields",
        description: "Please enter your OTP",
      });
      setIsLoading(false);
      return;
    }

    if (otp.length !== 6) {
      toast({
        variant: "destructive",
        title: "Invalid OTP",
        description: "Please enter a 6-digit code",
      });
      setIsLoading(false);
      return;
    }

    try {
      // Step 1: Verify OTP
      const verifyRes = await axios.post(`${backend_url}/otp/verify-otp`, {
        email,
        otp,
        authMethod: authMethod || 'email'
      });

      if (verifyRes.data.success) {
        
        // ✅✅✅ STEP 2: MARK USER AS VERIFIED IN DATABASE (THIS IS CRITICAL!) ✅✅✅
        try {
          if (authMethod === 'email') {
            await axios.post(`${backend_url}/api/authemail/verify`, { email });
            console.log("✅ Email user marked as verified in database");
          } else if (authMethod === 'google') {
            await axios.post(`${backend_url}/api/account/verify`, { email });
            console.log("✅ Google account marked as verified in database");
          }
        } catch (verifyError: any) {
          console.error("Failed to mark user as verified:", verifyError.response?.data || verifyError);
          // Continue anyway - OTP is already verified
          toast({
            variant: "destructive",
            title: "Warning",
            description: "OTP verified but couldn't update verification status. Please contact support.",
          });
        }

        toast({
          title: "OTP Verified ✅",
          description: "Authentication successful!",
        });

        // Step 3: Handle based on auth method
        if (authMethod === 'google') {
          // For Google auth, store token and user data
          if (tempToken) {
            sessionStorage.setItem("jwt", tempToken);
          }
          if (pendingUserData) {
            const userData = JSON.parse(pendingUserData);
            sessionStorage.setItem("user", JSON.stringify(userData));
          }
        } else {
          // For email auth - store user data
          if (verifyRes.data.user) {
            sessionStorage.setItem("user", JSON.stringify(verifyRes.data.user));
          } else if (pendingUserData) {
            const userData = JSON.parse(pendingUserData);
            sessionStorage.setItem("user", JSON.stringify(userData));
          }
          
          // Clear any existing token for email users
          sessionStorage.removeItem("jwt");
          
          // Set a flag to indicate email-only login
          sessionStorage.setItem("isEmailLoggedIn", "true");
        }

        // Step 4: Clear pending data
        sessionStorage.removeItem("pendingEmail");
        sessionStorage.removeItem("pendingUserData");
        sessionStorage.removeItem("pendingAuthMethod");
        sessionStorage.removeItem("tempToken");

        // Verify data was stored correctly
        const storedUser = sessionStorage.getItem("user");
        console.log("Stored user:", storedUser ? "Yes" : "No");
        
        if (!storedUser) {
          console.error("No user data stored after verification");
        }

        // Step 5: Trigger user change event
        window.dispatchEvent(new Event("userChange"));

        // Step 6: Redirect to main page
        navigate("/", { replace: true });
        
      } else {
        toast({
          variant: "destructive",
          title: "Invalid OTP",
          description: verifyRes.data.message || "Please try again",
        });
      }
    } catch (err: any) {
      console.error("❌ OTP verification error:", err);
      toast({
        variant: "destructive",
        title: "Error",
        description: err.response?.data?.message || "Something went wrong",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOTP = async () => {
    if (!email) {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Email not found. Please try logging in again.",
      });
      navigate("/login");
      return;
    }

    if (!canResend) {
      toast({
        title: "Please wait",
        description: `You can resend OTP in ${timer} seconds`,
      });
      return;
    }

    setResendLoading(true);
    try {
      const res = await axios.post(`${backend_url}/otp/send-otp`, { 
        email,
        authMethod: authMethod || 'email'
      });
      
      if (res.data.success) {
        toast({
          title: "OTP Resent",
          description: "A new verification code has been sent to your email",
        });
        
        // Reset timer
        setTimer(120);
        setCanResend(false);
      }
    } catch (err: any) {
      console.error("❌ Resend OTP error:", err);
      toast({
        variant: "destructive",
        title: "Error",
        description: err.response?.data?.message || "Failed to resend OTP",
      });
    } finally {
      setResendLoading(false);
    }
  };

  const handleGoBack = () => {
    // Clear all pending data
    sessionStorage.removeItem("pendingEmail");
    sessionStorage.removeItem("pendingUserData");
    sessionStorage.removeItem("pendingAuthMethod");
    sessionStorage.removeItem("tempToken");
    
    navigate("/login");
  };

  // If no email is found, redirect to login
  useEffect(() => {
    if (!email) {
      toast({
        variant: "destructive",
        title: "Session expired",
        description: "Please log in again",
      });
      navigate("/login", { replace: true });
    }
  }, [email, navigate]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#f3f4f6] p-4">
      <Card className="w-full max-w-md border border-gray-200 shadow-xl bg-white rounded-2xl">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-semibold text-gray-900">
            Verify Your Email
          </CardTitle>
          <p className="text-sm text-gray-600 mt-2">
            We've sent a 6-digit verification code to
          </p>
          <p className="text-sm font-medium text-gray-900">{email}</p>
        </CardHeader>
        
        <CardContent>
          <form onSubmit={handleVerify} className="space-y-6">
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">
                Enter Verification Code
              </label>
              <Input
                type="text"
                placeholder="Enter 6-digit code"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="h-12 text-center text-2xl font-bold tracking-[0.5em] border border-gray-300 rounded-xl focus-visible:ring-2 focus-visible:ring-red-500"
                maxLength={6}
                pattern="\d{6}"
                required
                autoFocus
              />
            </div>

            <Button
              type="submit"
              className="w-full h-12 bg-gradient-to-r from-red-500 to-red-700 text-white font-semibold rounded-xl shadow-md hover:opacity-95 transition disabled:opacity-50"
              disabled={isLoading || otp.length !== 6}
            >
              {isLoading ? "Verifying..." : "Verify & Continue"}
            </Button>

            <div className="text-center space-y-4">
              <p className="text-sm text-gray-600">
                Didn't receive the code?{" "}
                {canResend ? (
                  <button
                    onClick={handleResendOTP}
                    disabled={resendLoading}
                    className="text-red-600 font-semibold hover:text-red-700 disabled:opacity-50"
                  >
                    {resendLoading ? "Sending..." : "Resend OTP"}
                  </button>
                ) : (
                  <span className="text-gray-500">
                    Resend OTP in {timer}s
                  </span>
                )}
              </p>
              
              <Button
                type="button"
                variant="outline"
                onClick={handleGoBack}
                className="w-full h-10 text-gray-600 border-gray-300 hover:bg-gray-50"
              >
                Use Different Email
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default VerifyOTP;