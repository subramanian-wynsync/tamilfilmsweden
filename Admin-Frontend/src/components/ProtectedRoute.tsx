// import React from "react";
// import { Navigate } from "react-router-dom";

// type Props = {
//   allowedRoles: string[];
//   children: React.ReactNode;
// };

// const ProtectedRoute = ({ allowedRoles, children }: Props) => {
//   const isLoggedIn =
//     sessionStorage.getItem("isLoggedIn") === "true" ||
//     sessionStorage.getItem("isLoggedIn") === "true";

//   if (!isLoggedIn) return <Navigate to="/login" replace />;

//   const role =
//     sessionStorage.getItem("role") ||
//     sessionStorage.getItem("role") ||
//     "agency";

//   if (!allowedRoles.includes(role)) {
//     return <Navigate to="/login" replace />;
//   }

//   return <>{children}</>;
// };

// export default ProtectedRoute;


// import { Navigate } from "react-router-dom";

// type Props = {
//   allowedRoles?: string[];
//   children: React.ReactNode;
// };

// const ProtectedRoute = ({ allowedRoles = [], children }: Props) => {
//   const isLoggedIn =
//     sessionStorage.getItem("isLoggedIn") === "true" ||
//     sessionStorage.getItem("isLoggedIn") === "true" ||
//     sessionStorage.getItem("loggedIn") === "true" ||
//     sessionStorage.getItem("loggedIn") === "true";

//   const role =
//     sessionStorage.getItem("role") ||
//     sessionStorage.getItem("role") ||
//     "";

//   if (!isLoggedIn) return <Navigate to="/" replace />;

//   if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
//     return <Navigate to="/dashboard" replace />;
//   }

//   return <>{children}</>;
// };

// export default ProtectedRoute;
import { Navigate } from "react-router-dom";

type Props = {
  children: React.ReactNode;
};

const ProtectedRoute = ({ children }: Props) => {
  const isLoggedIn =
    sessionStorage.getItem("isLoggedIn") === "true" ||
    sessionStorage.getItem("isLoggedIn") === "true" ||
    sessionStorage.getItem("loggedIn") === "true" ||
    sessionStorage.getItem("loggedIn") === "true";

  if (!isLoggedIn) return <Navigate to="/" replace />;
  return <>{children}</>;
};

export default ProtectedRoute;
