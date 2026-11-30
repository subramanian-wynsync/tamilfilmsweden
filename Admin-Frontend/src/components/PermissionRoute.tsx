// import React from "react";
// import { Navigate } from "react-router-dom";

// type Props = {
//   permission: "movie" | "revenue" | "scanner";
//   children: React.ReactNode;
// };

// const PermissionRoute = ({ permission, children }: Props) => {
//   const isLoggedIn =
//     sessionStorage.getItem("isLoggedIn") === "true" ||
//     sessionStorage.getItem("isLoggedIn") === "true";

//   if (!isLoggedIn) return <Navigate to="/login" replace />;

//   const role =
//     sessionStorage.getItem("role") ||
//     sessionStorage.getItem("role") ||
//     "agency";

//   // ✅ Admin sees everything
//   if (role === "admin") return <>{children}</>;

//   // ✅ Agency = check permissions
//   let permissions: string[] = [];
//   try {
//     permissions = JSON.parse(sessionStorage.getItem("permissions") || "[]");
//   } catch {
//     permissions = [];
//   }

//   if (!permissions.includes(permission)) {
//     return <Navigate to="/dashboard" replace />;
//   }

//   return <>{children}</>;
// };

// export default PermissionRoute;


"use client";

import React from "react";
import { Navigate } from "react-router-dom";

type Permission = "movie" | "revenue" | "scanner";

type PermissionRouteProps = {
  allow: Permission[];
  children: React.ReactNode;
};

const PermissionRoute = ({ allow, children }: PermissionRouteProps) => {
  const isLoggedIn =
    sessionStorage.getItem("isLoggedIn") === "true" ||
    sessionStorage.getItem("isLoggedIn") === "true";

  if (!isLoggedIn) return <Navigate to="/" replace />;

  const role =
    sessionStorage.getItem("role") ||
    sessionStorage.getItem("role") ||
    "agency";

  // ✅ ADMIN sees everything
  if (role === "admin") return <>{children}</>;

  // ✅ read permissions safely
  const raw =
    sessionStorage.getItem("permissions") ||
    sessionStorage.getItem("permissions");

  let permissions: Permission[] = [];

  try {
    const parsed = raw ? JSON.parse(raw) : [];

    // ✅ if backend stored as object {movie:true}
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      permissions = Object.keys(parsed)
        .filter((k) => parsed[k] === true)
        .map((k) => k.toLowerCase() as Permission);
    } 
    // ✅ if backend stored as array ["movie"]
    else if (Array.isArray(parsed)) {
      permissions = parsed.map((p) => p.toLowerCase() as Permission);
    }
  } catch {
    permissions = [];
  }

  const ok = allow.some((p) => permissions.includes(p));

  if (!ok) return <Navigate to="/dashboard" replace />;

  return <>{children}</>;
};

export default PermissionRoute;
