// import bcrypt from "bcryptjs";
// import AdminUser from "../Models/adminUser.js";

// /**
//  * REGISTER (Admin creates agency/manage users)
//  * body: { username, email, password, permissions }
//  */
// export const registerAdmin = async (req, res) => {
//   try {
//     const { username, email, password, permissions } = req.body;

//     if (!username || !email || !password) {
//       return res.status(400).json({
//         success: false,
//         message: "Username, email, and password are required",
//       });
//     }

//     const cleanUsername = username.trim().toLowerCase();
//     const cleanEmail = email.trim().toLowerCase();

//     const exists = await AdminUser.findOne({ username: cleanUsername });
//     if (exists) {
//       return res.status(400).json({
//         success: false,
//         message: "Username already exists",
//       });
//     }

//     let perms = [];
//     if (permissions && Array.isArray(permissions)) {
//       perms = permissions.map((p) => String(p).toLowerCase());
//     }

//     const hashed = await bcrypt.hash(password.trim(), 10);

//     const user = await AdminUser.create({
//       username: cleanUsername,
//       email: cleanEmail,
//       password: hashed,
//       role: "agency",
//       permissions: perms,
//       access: "agency",
//     });

//     return res.status(201).json({
//       success: true,
//       message: "Registered successfully",
//       userId: user._id,
//       username: user.username,
//       email: user.email,
//       role: user.role,
//       permissions: user.permissions,
//     });
//   } catch (err) {
//     console.error("REGISTER ERROR:", err);

//     if (err.code === 11000) {
//       return res.status(400).json({
//         success: false,
//         message: "Username already exists",
//       });
//     }

//     return res.status(500).json({
//       success: false,
//       message: "Server error during registration",
//     });
//   }
// };

// /**
//  * LOGIN
//  * body: { username, password }
//  */
// export const loginAdmin = async (req, res) => {
//   try {
//     const { username, password } = req.body;

//     if (!username || !password) {
//       return res.status(400).json({
//         success: false,
//         message: "Username and password required",
//       });
//     }

//     const cleanUsername = username.trim().toLowerCase();
//     const cleanPassword = password.trim();

//     /**
//      * ✅ DEFAULT ADMIN LOGIN
//      * If admin exists in DB → login from DB.
//      * Else fallback to admin/admin
//      */
//     if (cleanUsername === "admin") {
//       const adminInDb = await AdminUser.findOne({ username: "admin" });

//       // DB admin login
//       if (adminInDb) {
//         const ok = await bcrypt.compare(cleanPassword, adminInDb.password);
//         if (!ok) {
//           return res.status(401).json({
//             success: false,
//             message: "Invalid admin password",
//           });
//         }

//         return res.json({
//           success: true,
//           message: "Admin login successful",
//           userId: adminInDb._id,
//           username: adminInDb.username,
//           email: adminInDb.email || "admin@tfs.com",
//           role: "admin",
//           permissions: ["movie", "revenue", "scanner"],
//           access: "admin",
//         });
//       }

//       // fallback admin/admin
//       if (cleanPassword === "admin") {
//         return res.json({
//           success: true,
//           message: "Admin login successful",
//           userId: "default-admin",
//           username: "admin",
//           email: "admin@tfs.com",
//           role: "admin",
//           permissions: ["movie", "revenue", "scanner"],
//           access: "admin",
//         });
//       }

//       return res.status(401).json({
//         success: false,
//         message: "Invalid admin password",
//       });
//     }

//     // ✅ NORMAL DB LOGIN
//     const user = await AdminUser.findOne({ username: cleanUsername });
//     if (!user) {
//       return res.status(400).json({
//         success: false,
//         message: "User not found",
//       });
//     }

//     const ok = await bcrypt.compare(cleanPassword, user.password);
//     if (!ok) {
//       return res.status(401).json({
//         success: false,
//         message: "Invalid password",
//       });
//     }

//     return res.json({
//       success: true,
//       message: "Login successful",
//       userId: user._id,
//       username: user.username,
//       email: user.email || "",
//       role: user.role || "agency",
//       permissions: user.permissions || [],
//       access: user.access || "agency",
//     });
//   } catch (err) {
//     console.error("LOGIN ERROR:", err);
//     return res.status(500).json({
//       success: false,
//       message: "Server error during login",
//     });
//   }
// };

// /**
//  * CHANGE PASSWORD
//  * body: { username, oldPassword, newPassword }
//  *
//  * ✅ If admin not in DB yet and oldPassword=="admin",
//  * we auto-create admin in DB with new password.
//  */
// export const changePasswordAdmin = async (req, res) => {
//   try {
//     const { username, oldPassword, newPassword } = req.body;

//     if (!username || !oldPassword || !newPassword) {
//       return res.status(400).json({
//         success: false,
//         message: "Username, old password, and new password are required",
//       });
//     }

//     const cleanUsername = username.trim().toLowerCase();
//     const cleanOld = oldPassword.trim();
//     const cleanNew = newPassword.trim();

//     // ✅ ADMIN CHANGE PASSWORD DIRECTLY
//     if (cleanUsername === "admin") {
//       let adminUser = await AdminUser.findOne({ username: "admin" });

//       // if admin exists in DB -> verify old password with DB
//       if (adminUser) {
//         const ok = await bcrypt.compare(cleanOld, adminUser.password);
//         if (!ok) {
//           return res.status(401).json({
//             success: false,
//             message: "Old admin password incorrect",
//           });
//         }

//         adminUser.password = await bcrypt.hash(cleanNew, 10);
//         await adminUser.save();

//         return res.json({
//           success: true,
//           message: "Admin password updated successfully",
//         });
//       }

//       // if admin NOT in DB -> allow only if old matches fallback admin
//       if (cleanOld !== "admin") {
//         return res.status(401).json({
//           success: false,
//           message: "Old admin password incorrect",
//         });
//       }

//       // auto-create admin in DB with new password
//       const hashedNew = await bcrypt.hash(cleanNew, 10);

//       await AdminUser.create({
//         username: "admin",
//         email: "admin@tfs.com",
//         password: hashedNew,
//         role: "admin",
//         permissions: ["movie", "revenue", "scanner"],
//         access: "admin",
//       });

//       return res.json({
//         success: true,
//         message: "Admin password set successfully",
//       });
//     }

//     // ✅ NORMAL USER CHANGE PASSWORD
//     const user = await AdminUser.findOne({ username: cleanUsername });
//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: "User not found",
//       });
//     }

//     const ok = await bcrypt.compare(cleanOld, user.password);
//     if (!ok) {
//       return res.status(401).json({
//         success: false,
//         message: "Old password incorrect",
//       });
//     }

//     user.password = await bcrypt.hash(cleanNew, 10);
//     await user.save();

//     return res.json({
//       success: true,
//       message: "Password changed successfully",
//     });
//   } catch (err) {
//     console.error("CHANGE PASSWORD ERROR:", err);
//     res.status(500).json({
//       success: false,
//       message: "Server error while changing password",
//     });
//   }
// };

// /**
//  * ✅ NEW: GET ALL REGISTERED AGENCY/MANAGE USERS
//  * Route: GET /adminAuth/users
//  *
//  * NOTE: password is NOT returned for security.
//  */
// export const getAllAdminUsers = async (req, res) => {
//   try {
//     // exclude password field
//     const users = await AdminUser.find({ role: { $ne: "admin" } })
//       .select("username email role permissions access createdAt")
//       .sort({ createdAt: -1 });

//     return res.json({
//       success: true,
//       users,
//     });
//   } catch (err) {
//     console.error("GET USERS ERROR:", err);
//     return res.status(500).json({
//       success: false,
//       message: "Failed to fetch users",
//     });
//   }
// };



import bcrypt from "bcryptjs";
import AdminUser from "../Models/adminUser.js";

/**
 * REGISTER
 * POST /api/adminAuth/register
 */
export const registerAdmin = async (req, res) => {
  try {
    const { username, email, password, permissions } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Username, email, and password are required",
      });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    const exists = await AdminUser.findOne({ username: cleanUsername });
    if (exists) {
      return res.status(400).json({
        success: false,
        message: "Username already exists",
      });
    }

    let perms = [];
    if (permissions && Array.isArray(permissions)) {
      perms = permissions.map((p) => String(p).toLowerCase());
    }

    const hashed = await bcrypt.hash(password.trim(), 10);

    const user = await AdminUser.create({
      username: cleanUsername,
      email: cleanEmail,
      password: hashed,
      role: "agency",
      permissions: perms,
      access: "agency",
      status: "active", // ✅ default active
    });

    return res.status(201).json({
      success: true,
      message: "Registered successfully",
      userId: user._id,
      username: user.username,
      email: user.email,
      role: user.role,
      permissions: user.permissions,
      status: user.status,
    });
  } catch (err) {
    console.error("REGISTER ERROR:", err);

    if (err.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Username already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Server error during registration",
    });
  }
};

/**
 * LOGIN
 * POST /api/adminAuth/login
 */
export const loginAdmin = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: "Username and password required",
      });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanPassword = password.trim();

    // ✅ DEFAULT ADMIN LOGIN (DB first, else fallback admin/admin)
    if (cleanUsername === "admin") {
      const adminInDb = await AdminUser.findOne({ username: "admin" });

      if (adminInDb) {
        const ok = await bcrypt.compare(cleanPassword, adminInDb.password);
        if (!ok) {
          return res.status(401).json({
            success: false,
            message: "Invalid admin password",
          });
        }

        return res.json({
          success: true,
          message: "Admin login successful",
          userId: adminInDb._id,
          username: adminInDb.username,
          email: adminInDb.email || "admin@tfs.com",
          role: "admin",
          permissions: ["movie", "revenue", "scanner"],
          access: "admin",
        });
      }

      if (cleanPassword === "admin") {
        return res.json({
          success: true,
          message: "Admin login successful",
          userId: "default-admin",
          username: "admin",
          email: "admin@tfs.com",
          role: "admin",
          permissions: ["movie", "revenue", "scanner"],
          access: "admin",
        });
      }

      return res.status(401).json({
        success: false,
        message: "Invalid admin password",
      });
    }

    // ✅ NORMAL LOGIN
    const user = await AdminUser.findOne({ username: cleanUsername });
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "User not found",
      });
    }

    // ✅ BLOCK inactive users
    if (user.status === "inactive") {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive. Contact admin.",
      });
    }

    const ok = await bcrypt.compare(cleanPassword, user.password);
    if (!ok) {
      return res.status(401).json({
        success: false,
        message: "Invalid password",
      });
    }

    return res.json({
      success: true,
      message: "Login successful",
      userId: user._id,
      username: user.username,
      email: user.email || "",
      role: user.role || "agency",
      permissions: user.permissions || [],
      access: user.access || "agency",
      status: user.status || "active",
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Server error during login",
    });
  }
};

/**
 * CHANGE PASSWORD
 * PUT /api/adminAuth/change-password
 */
export const changePasswordAdmin = async (req, res) => {
  try {
    const { username, oldPassword, newPassword } = req.body;

    if (!username || !oldPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Username, old password, and new password are required",
      });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanOld = oldPassword.trim();
    const cleanNew = newPassword.trim();

    if (cleanUsername === "admin") {
      let adminUser = await AdminUser.findOne({ username: "admin" });

      if (adminUser) {
        const ok = await bcrypt.compare(cleanOld, adminUser.password);
        if (!ok) {
          return res.status(401).json({
            success: false,
            message: "Old admin password incorrect",
          });
        }

        adminUser.password = await bcrypt.hash(cleanNew, 10);
        await adminUser.save();

        return res.json({
          success: true,
          message: "Admin password updated successfully",
        });
      }

      if (cleanOld !== "admin") {
        return res.status(401).json({
          success: false,
          message: "Old admin password incorrect",
        });
      }

      const hashedNew = await bcrypt.hash(cleanNew, 10);

      await AdminUser.create({
        username: "admin",
        email: "admin@tfs.com",
        password: hashedNew,
        role: "admin",
        permissions: ["movie", "revenue", "scanner"],
        access: "admin",
        status: "active",
      });

      return res.json({
        success: true,
        message: "Admin password set successfully",
      });
    }

    const user = await AdminUser.findOne({ username: cleanUsername });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const ok = await bcrypt.compare(cleanOld, user.password);
    if (!ok) {
      return res.status(401).json({
        success: false,
        message: "Old password incorrect",
      });
    }

    user.password = await bcrypt.hash(cleanNew, 10);
    await user.save();

    return res.json({
      success: true,
      message: "Password changed successfully",
    });
  } catch (err) {
    console.error("CHANGE PASSWORD ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Server error while changing password",
    });
  }
};

/**
 * ✅ GET ALL USERS (NO PASSWORD)
 * GET /api/adminAuth/users
 */
export const getAllAdminUsers = async (req, res) => {
  try {
    const users = await AdminUser.find({ role: { $ne: "admin" } })
      .select("username email role permissions access status createdAt")
      .sort({ createdAt: -1 });

    return res.json({
      success: true,
      users,
    });
  } catch (err) {
    console.error("GET USERS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

/**
 * ✅ UPDATE USER STATUS
 * PUT /api/adminAuth/users/:id/status
 */
export const updateAdminUserStatus = async (req, res) => {
  try {
    const { id } = req.body;
    const { status } = req.body; // "active" | "inactive"

    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status",
      });
    }

    const user = await AdminUser.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).select("username email status");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.json({
      success: true,
      message: "Status updated",
      user,
    });
  } catch (err) {
    console.error("UPDATE STATUS ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Failed to update status",
    });
  }
};