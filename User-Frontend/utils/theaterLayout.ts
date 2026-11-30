// utils/theaterLayout.ts
export const THEATER_LAYOUT = {
  rows: 18, // Total rows
  seatsPerRow: [19, 19, 21, 21, 21, 21, 21, 21, 19, 19, 19, 19, 19, 19, 19, 19, 19, 7],
  gapAfterRow: 7, // Add gap after row 8 (0-indexed)
};

export const getSeatsByRow = () => {
  const seatsByRow: { [key: number]: number[] } = {};
  
  THEATER_LAYOUT.seatsPerRow.forEach((seats, rowIndex) => {
    const rowNumber = rowIndex + 1;
    seatsByRow[rowNumber] = [];
    for (let seatNum = 1; seatNum <= seats; seatNum++) {
      seatsByRow[rowNumber].push(seatNum);
    }
  });
  
  return seatsByRow;
};

export const getTotalSeats = () => {
  return THEATER_LAYOUT.seatsPerRow.reduce((sum, seats) => sum + seats, 0);
};