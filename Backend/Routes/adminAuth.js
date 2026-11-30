// import express from "express";
// import {
//   registerAdmin,
//   loginAdmin,
//   changePasswordAdmin,
// } from "../controller/adminAuthcontroller.js";

// const adminrouter = express.Router();

// adminrouter.post("/register", registerAdmin);
// adminrouter.post("/login", loginAdmin);
// adminrouter.put("/change-password", changePasswordAdmin);

// export default adminrouter;


import express from "express";
import {
  registerAdmin,
  loginAdmin,
  changePasswordAdmin,
  getAllAdminUsers,
  updateAdminUserStatus,
} from "../controller/adminAuthcontroller.js";

const adminrouter = express.Router();

adminrouter.post("/register", registerAdmin);
adminrouter.post("/login", loginAdmin);
adminrouter.put("/change-password", changePasswordAdmin);
adminrouter.get("/users", getAllAdminUsers);

// ✅ NEW
adminrouter.put("/users/id/status", updateAdminUserStatus);

export default adminrouter;