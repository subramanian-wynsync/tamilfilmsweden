
import React, { useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, CreditCard } from "lucide-react";

interface Props {
  name: string;
  email: string;
  phone: string;
  setName: (v: string) => void;
  setEmail: (v: string) => void;
  setPhone: (v: string) => void;
}

const TicketForm: React.FC<Props> = ({ name, email, phone, setName, setEmail, setPhone, nameRef, emailRef, phoneRef  }) => {

 useEffect(() => {
  const user = sessionStorage.getItem("user");
  if (user) {
    const parsedUser = JSON.parse(user);
    setName(parsedUser.fullName || "");
    setEmail(parsedUser.email || "");
    setPhone(parsedUser.phone || ""); // ✅ ADD THIS
  }
}, [setName, setEmail, setPhone]);

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="name" className="text-lg flex items-center gap-2">
          <Users className="w-5 h-5 text-[#00c7a9]" /> Name
        </Label>
        <Input
          id="name"
          type="text"
            ref={nameRef}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
          className="text-lg p-6 border-2 focus:border-accent"
        />
      </div>

      <div className="space-y-2 mt-3">
        <Label htmlFor="email" className="text-lg flex items-center gap-2">
          <CreditCard className="w-5 h-5 text-[#00c7a9]" /> Email
        </Label>
        <Input
          id="email"
          type="email"
            ref={emailRef}
          value={email}
          readOnly
          className="text-lg p-6 border-2 focus:border-accent bg-gray-100 cursor-not-allowed"
        />
      </div>

      <div className="space-y-2 mt-3">
        <Label htmlFor="phone" className="text-lg flex items-center gap-2">
          <Users className="w-5 h-5 text-[#00c7a9]" /> Contact Number
        </Label>
        <Input
          id="phone"
          type="tel"
          inputMode="numeric"
          value={phone}
           ref={phoneRef}
          minLength={10}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Enter your mobile number"
          className="text-lg p-6 border-2 focus:border-accent"
        />
      </div>
    </>
  );
};

export default TicketForm;
