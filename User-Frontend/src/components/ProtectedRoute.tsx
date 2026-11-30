import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children }) => {
  const user = JSON.parse(sessionStorage.getItem("user"));
  const [isAuth, setIsAuth] = useState(!!user);
  const [loading, setLoading] = useState(false); // no need for async delay now

  return isAuth ? children : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
