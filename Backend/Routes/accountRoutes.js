import express from "express";
import { 
  accountEmailLogin, 
  accountGoogleLogin,
  verifyAccount // ✅ ADD THIS IMPORT
} from "../controller/accountController.js";

const accountrouter = express.Router();

accountrouter.post("/email-login", accountEmailLogin);
accountrouter.post("/google-login", accountGoogleLogin);
accountrouter.post("/verify", verifyAccount); // ✅ ADD THIS ROUTE

export default accountrouter;