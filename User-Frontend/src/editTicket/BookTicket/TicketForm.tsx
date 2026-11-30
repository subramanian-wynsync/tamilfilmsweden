import React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface TicketFormProps {
  name: string;
  email: string;
  phone: string;
  setName: (val: string) => void;
  setEmail: (val: string) => void;
  setPhone: (val: string) => void;
  readOnly?: boolean; // 👈 optional (you can edit or make readonly)
}

const TicketForm: React.FC<TicketFormProps> = ({
  name,
  email,
  phone,
  setName,
  setEmail,
  setPhone,
  readOnly = false, // default: editable
}) => {
  return (
    <div className="space-y-4">
      <div>
        <Label htmlFor="name">Full Name</Label>
        <Input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter your name"
          readOnly={readOnly}
        />
      </div>

      <div>
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Enter your email"
          readOnly={readOnly}
        />
      </div>

      <div>
        <Label htmlFor="phone">Phone</Label>
        <Input
          id="phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Enter your phone"
          readOnly={readOnly}
        />
      </div>
    </div>
  );
};

export default TicketForm;
