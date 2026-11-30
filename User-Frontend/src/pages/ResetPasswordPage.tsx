// ResetPasswordPage.tsx
import { backend_url } from "@/config";
import { useSearchParams } from "react-router-dom";

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token"); // Get token from URL

  // Form to set new password
  const handleSubmit = async (newPassword) => {
    await fetch(`${backend_url}/api/auth/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, newPassword }),
    });
  };

  return (
    <div>
      <h2>Reset Password</h2>
      <form onSubmit={handleSubmit}>
        <input type="password" placeholder="New Password" />
        <button>Reset</button>
      </form>
    </div>
  );
};
