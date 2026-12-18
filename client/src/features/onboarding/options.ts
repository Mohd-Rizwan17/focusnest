export const ROLE_OPTIONS = [
  {
    id: "school",
    title: "School student",
    description: "Class and School Name",
    disabled: true,
  },
  {
    id: "college",
    title: "College student",
    description: "Course, year and college name",
    disabled: false,
  },
  {
    id: "institute",
    title: "Institute student",
    description: "Course/batch and institute name",
    disabled: false,
  },
] as const;

export const PURPOSE_OPTIONS = [
  { id: "exam-prep", label: "Exam preparation" },
  { id: "skills", label: "Skills improve" },
  { id: "placement", label: "Placement prep" },
  { id: "other", label: "Other" },
] as const;

export const YEAR_OPTIONS = [
  { id: "1", text: "1st year" },
  { id: "2", text: "2nd year" },
  { id: "3", text: "3rd year" },
  { id: "4", text: "4th year" },
  { id: "5+", text: "5th year or more" },
] as const;
