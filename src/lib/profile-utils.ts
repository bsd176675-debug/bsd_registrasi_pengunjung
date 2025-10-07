/**
 * Utility functions for the Petugas Profile page
 */

/**
 * Format date to Indonesian locale
 * Example: "2025-10-03T09:32:45.000000Z" → "3 Okt 2025 09:32"
 */
export function formatTanggalLokal(dateString: string): string {
  const date = new Date(dateString);

  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];

  const day = date.getDate();
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${day} ${month} ${year} ${hours}:${minutes}`;
}

/**
 * Get initials from full name
 * Example: "Sulthan Security" → "SS"
 */
export function getInitials(fullName: string): string {
  const names = fullName.trim().split(" ");
  if (names.length === 1) {
    return names[0].substring(0, 2).toUpperCase();
  }
  return (names[0][0] + names[names.length - 1][0]).toUpperCase();
}

/**
 * Validate password strength
 * Returns validation status and strength level
 */
export function validatePassword(password: string): {
  isValid: boolean;
  strength: "weak" | "medium" | "strong";
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 8) {
    errors.push("Password minimal 8 karakter");
  }

  if (!/[a-zA-Z]/.test(password)) {
    errors.push("Password harus mengandung huruf");
  }

  if (!/\d/.test(password)) {
    errors.push("Password harus mengandung angka");
  }

  const isValid = errors.length === 0;

  // Calculate strength
  let strength: "weak" | "medium" | "strong" = "weak";
  if (
    password.length >= 8 &&
    /[a-zA-Z]/.test(password) &&
    /\d/.test(password)
  ) {
    if (
      password.length >= 12 &&
      /[A-Z]/.test(password) &&
      /[a-z]/.test(password) &&
      /[!@#$%^&*]/.test(password)
    ) {
      strength = "strong";
    } else {
      strength = "medium";
    }
  }

  return { isValid, strength, errors };
}
