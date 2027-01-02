// Pure calculations, no page or database code.

export const total = (days) => [...days].reduce((sum, day) => sum + day, 0);
export const peso = (amount) => "₱" + amount.toLocaleString("en-PH");

// The calendar date in the Philippines, e.g. 2027-01-03.
export const manilaDate = (time = Date.now()) =>
  new Date(time).toLocaleDateString("en-CA", { timeZone: "Asia/Manila" });
