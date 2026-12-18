// "YYYY-MM-DD" se umar (server ke calculateAge jaisa, UTC)
export function calculateAge(dateOfBirth: string, now: Date = new Date()): number {
  const [year = 0, month = 0, day = 0] = dateOfBirth.split("-").map(Number);
  let age = now.getUTCFullYear() - year;
  const monthDiff = now.getUTCMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < day)) age -= 1;
  return age;
}
