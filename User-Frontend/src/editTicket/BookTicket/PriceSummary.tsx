import React from "react";

interface Props {
  adult: number;
  kids: number;
  ticketPrice: { adult: number; kids: number };
  totalSeatsSelected: number;
  calculateTotal: () => number;
  ticketType?: string;
}

const PriceSummary: React.FC<Props> = ({ 
  adult, 
  kids, 
  ticketPrice, 
  totalSeatsSelected, 
  calculateTotal,
  ticketType 
}) => {
  return (
    <div className="space-y-6 border-2 border-border rounded-lg p-4 sm:p-6 bg-gradient-to-br from-blue-50 to-green-50">
      {/* Ticket Type Badge */}
      {ticketType && (
        <div className="mb-2">
          <span className="inline-block px-3 py-1 text-sm font-semibold bg-[#00c7a9] text-white rounded-full">
            {ticketType === "videoSpeed" ? "Video Speed" : 
             ticketType === "online" ? "Online" : 
             ticketType}
          </span>
        </div>
      )}
      
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div className="flex-1">
          <label className="text-lg font-semibold block">Adult</label>
          <span className="text-sm text-gray-600">SEK {ticketPrice.adult} each</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-lg font-bold min-w-[2rem] text-center">{adult}</span>
          <span className="text-lg font-bold text-[#0072ff] min-w-[5rem] text-right">
            SEK {adult * ticketPrice.adult}
          </span>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div className="flex-1">
          <label className="text-lg font-semibold block">Kids/Extras</label>
          <span className="text-sm text-gray-600">SEK {ticketPrice.kids} each</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-lg font-bold min-w-[2rem] text-center">{kids}</span>
          <span className="text-lg font-bold text-[#0072ff] min-w-[5rem] text-right">
            SEK {kids * ticketPrice.kids}
          </span>
        </div>
      </div>

      <div className="pt-4 border-t-2 border-border">
        <div className="flex justify-between items-center mb-2">
          <span className="text-lg font-semibold">Total Seats</span>
          <span className="text-lg font-bold">{totalSeatsSelected}</span>
        </div>
        
        <div className="pt-2 border-t border-gray-300">
          <div className="flex flex-col sm:flex-row justify-between items-center p-4 bg-accent/10 rounded-lg gap-2 sm:gap-4">
            <span className="text-xl font-bold">Total Amount:</span>
            <span className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-[#0072ff] to-[#00c6a7]">
              SEK {calculateTotal()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PriceSummary;