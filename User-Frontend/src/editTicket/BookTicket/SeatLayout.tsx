import React from "react";

interface Props {
  seatLayoutSets: number[][]; // each array represents how many seats per row
  bookedSeats: number[];
  selectedSeats: { seat: number; row: number }[];
  onSeatClick: (seatNumber: number, rowNumber: number) => void;
  isEditMode?: boolean; // ✅ NEW: Flag to indicate edit mode
  currentBookingSeats?: number[]; // ✅ NEW: Current booking's seat numbers
}

const SeatLayout: React.FC<Props> = ({
  seatLayoutSets,
  bookedSeats,
  selectedSeats,
  onSeatClick,
  isEditMode = false,
  currentBookingSeats = [],
}) => {
  let seatCounter = 1; // continuous seat numbering

  const isSeatBookedByCurrentUser = (seatNumber: number) => {
    return currentBookingSeats.includes(seatNumber);
  };

  const isSeatBookedByOthers = (seatNumber: number) => {
    return bookedSeats.includes(seatNumber) && !isSeatBookedByCurrentUser(seatNumber);
  };

  return (
    <div className="flex flex-col items-center gap-4 w-full">
      {/* Scrollable Seat Layout */}
      <div className="w-full overflow-x-auto">
        <div className="inline-flex flex-col items-center gap-3 px-4 min-w-max">
          {seatLayoutSets.map((row, rowIndex) => {
            const totalSeatsInRow = row[0];
            const isGapRow = rowIndex === 7; // Add gap after 8th row
            const isLastRow = rowIndex === seatLayoutSets.length - 1; // ✅ detect last row

            return (
              <React.Fragment key={rowIndex}>
                <div
                  className={`flex items-center gap-1.5 sm:gap-2 w-full ${
                    isLastRow ? "justify-start ps-10" : "justify-center"
                  }`}
                >
                  {/* Row number left */}
                  <span className="text-xs sm:text-sm text-gray-400 font-bold w-5 sm:w-6 text-right">
                    {rowIndex + 1}
                  </span>

                  {Array.from({ length: totalSeatsInRow }).map((_, seatIdx) => {
                    const seatNumber = seatCounter++;
                    
                    // Check seat status
                    const isSelected = selectedSeats.some(
                      (s) => s.seat === seatNumber
                    );
                    const isBookedByCurrentUser = isEditMode && isSeatBookedByCurrentUser(seatNumber);
                    const isBookedByOthers = isSeatBookedByOthers(seatNumber);
                    
                    // Determine seat color based on status
                    let seatColor = "bg-gray-300 hover:bg-gray-400"; // Default available
                    let isDisabled = false;
                    let titleText = "Available";

                    if (isBookedByOthers) {
                      seatColor = "bg-red-500 cursor-not-allowed";
                      isDisabled = true;
                      titleText = "Booked by others";
                    } else if (isBookedByCurrentUser) {
                      // User's current seat
                      if (isSelected) {
                        // Seat is selected (will be kept) - show as green
                        seatColor = "bg-green-500 cursor-pointer";
                        titleText = "Your seat (click to remove)";
                      } else {
                        // Seat is NOT selected (will be removed) - show as gray
                        seatColor = "bg-gray-300 hover:bg-gray-400 cursor-pointer";
                        titleText = "Will be removed (click to keep)";
                      }
                    } else if (isSelected) {
                      // New seat selected (not from current booking)
                      seatColor = "bg-green-500";
                      titleText = "Selected";
                    }

                    return (
                      <button
                        key={seatNumber}
                        onClick={() => onSeatClick(seatNumber, rowIndex + 1)}
                        disabled={isBookedByOthers}
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded text-[10px] sm:text-[12px] font-bold text-white ${seatColor} transition-all duration-200 transform ${
                          (isSelected || (isBookedByCurrentUser && isSelected)) ? "scale-110" : "scale-100"
                        }`}
                        title={titleText}
                      >
                        {seatNumber}
                      </button>
                    );
                  })}

                  {/* Row number right */}
                  <span className="text-xs sm:text-sm text-gray-400 font-bold w-5 sm:w-6 text-left">
                    {rowIndex + 1}
                  </span>
                </div>

                {/* ✅ Gap between 8th & 9th row */}
                {isGapRow && <div className="h-8 sm:h-10 w-full" />}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Enhanced Legend */}
      <div className="flex flex-wrap justify-center gap-4 mt-8 text-xs sm:text-sm text-gray-300">
        <div className="flex items-center space-x-1">
          <div className="w-4 h-4 bg-gray-300 rounded-sm border" />
          <span>Available / Will be removed</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-4 h-4 bg-green-500 rounded-sm border" />
          <span>Your Seats / Selected</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-4 h-4 bg-red-500 rounded-sm border" />
          <span>{isEditMode ? "Booked by others" : "Booked"}</span>
        </div>
      </div>
      
      {/* Edit mode notice */}
      {isEditMode && (
        <div className="mt-2 text-sm text-center space-y-1">
          <div className="text-green-600">
            💡 Your current seats are <strong>green</strong>. Click to remove them (they become gray).
          </div>
          <div className="text-gray-600">
            🔄 Gray seats will be <strong>removed from your booking</strong>. Click again to keep them.
          </div>
          <div className="text-blue-600">
            ✅ Select new available seats (gray) to add to your booking.
          </div>
        </div>
      )}
    </div>
  );
};

export default SeatLayout;