export type FieldDef = { key: string; label: string; type?: "text" | "email" | "tel" | "date" | "number" | "select" | "textarea"; options?: string[] };
export type SectionDef = { key: string; label: string; fields: FieldDef[] };

const STATES = ["Maharashtra", "Gujarat", "Karnataka", "Madhya Pradesh", "Delhi", "Goa", "Other"];

export const PROFILE_SECTIONS: SectionDef[] = [
  {
    key: "personal",
    label: "Personal Details",
    fields: [
      { key: "first_name", label: "First name" },
      { key: "middle_name", label: "Middle name" },
      { key: "last_name", label: "Last name" },
      { key: "name_in_hindi", label: "Name in Hindi" },
      { key: "dob", label: "Date of birth", type: "date" },
      { key: "gender", label: "Gender", type: "select", options: ["Male", "Female", "Other"] },
      { key: "admission_category", label: "Admission category", type: "select", options: ["OPEN", "OBC", "SC", "ST", "NT", "EWS", "Other"] },
      { key: "caste", label: "Caste" },
      { key: "sub_caste", label: "Sub caste" },
      { key: "religion", label: "Religion" },
      { key: "nationality", label: "Nationality", type: "select", options: ["Indian", "Other"] },
      { key: "domicile", label: "Domicile", type: "select", options: STATES },
      { key: "birth_place", label: "Birth place" },
      { key: "birth_state", label: "Birth state", type: "select", options: STATES },
      { key: "birth_district", label: "Birth district" },
      { key: "native_place", label: "Native place" },
      { key: "native_district", label: "Native district" },
      { key: "blood_group", label: "Blood group", type: "select", options: ["A+ve", "A-ve", "B+ve", "B-ve", "O+ve", "O-ve", "AB+ve", "AB-ve"] },
      { key: "aadhaar", label: "Aadhaar number" },
      { key: "physically_handicapped", label: "Physically handicapped", type: "select", options: ["No", "Yes"] },
      { key: "anti_ragging_no", label: "Anti-ragging undertaking no." },
    ],
  },
  {
    key: "contact",
    label: "Contact Details",
    fields: [
      { key: "mobile", label: "Mobile number", type: "tel" },
      { key: "alt_mobile", label: "Alternate mobile", type: "tel" },
      { key: "personal_email", label: "Personal email", type: "email" },
      { key: "alt_email", label: "Alternate email", type: "email" },
      { key: "current_address", label: "Current address", type: "textarea" },
      { key: "permanent_address", label: "Permanent address", type: "textarea" },
      { key: "city", label: "City" },
      { key: "pincode", label: "Pincode" },
    ],
  },
  {
    key: "family",
    label: "Family Details",
    fields: [
      { key: "father_name", label: "Father's name" },
      { key: "father_occupation", label: "Father's occupation" },
      { key: "father_mobile", label: "Father's mobile", type: "tel" },
      { key: "mother_name", label: "Mother's name" },
      { key: "mother_occupation", label: "Mother's occupation" },
      { key: "mother_mobile", label: "Mother's mobile", type: "tel" },
      { key: "guardian_name", label: "Guardian name" },
      { key: "annual_income", label: "Annual family income" },
    ],
  },
  {
    key: "education",
    label: "Education Details",
    fields: [
      { key: "ssc_board", label: "10th board" },
      { key: "ssc_year", label: "10th passing year", type: "number" },
      { key: "ssc_percent", label: "10th percentage" },
      { key: "hsc_board", label: "12th board" },
      { key: "hsc_year", label: "12th passing year", type: "number" },
      { key: "hsc_percent", label: "12th percentage" },
      { key: "grad_degree", label: "Graduation degree" },
      { key: "grad_university", label: "University" },
      { key: "grad_year", label: "Graduation year", type: "number" },
      { key: "grad_percent", label: "Graduation CGPA / %" },
    ],
  },
  {
    key: "bank",
    label: "Bank Details",
    fields: [
      { key: "bank_name", label: "Bank name" },
      { key: "account_holder", label: "Account holder" },
      { key: "account_no", label: "Account number" },
      { key: "ifsc", label: "IFSC code" },
      { key: "branch", label: "Branch" },
    ],
  },
  {
    key: "medical",
    label: "Medical Details",
    fields: [
      { key: "height", label: "Height (cm)" },
      { key: "weight", label: "Weight (kg)" },
      { key: "allergies", label: "Allergies" },
      { key: "conditions", label: "Medical conditions", type: "textarea" },
      { key: "emergency_contact", label: "Emergency contact", type: "tel" },
    ],
  },
  {
    key: "social",
    label: "Social Details",
    fields: [
      { key: "linkedin", label: "LinkedIn" },
      { key: "github", label: "GitHub" },
      { key: "portfolio", label: "Portfolio website" },
      { key: "instagram", label: "Instagram" },
    ],
  },
  {
    key: "skills",
    label: "Skills & Interests",
    fields: [
      { key: "technical", label: "Technical skills", type: "textarea" },
      { key: "languages", label: "Languages known" },
      { key: "hobbies", label: "Hobbies & interests", type: "textarea" },
      { key: "awards", label: "Awards / participation", type: "textarea" },
    ],
  },
];

export type ProfileData = {
  avatar_url?: string;
  [key: string]: Record<string, string> | string | undefined;
};

/** Percent of fields filled across all sections. */
export function completion(data: ProfileData): number {
  let total = 0;
  let filled = 0;
  for (const s of PROFILE_SECTIONS) for (const f of s.fields) {
    total++;
    const sec = data[s.key];
    if (typeof sec === "object" && sec !== null && (sec as Record<string, string>)[f.key]?.trim()) {
      filled++;
    }
  }
  return total ? Math.round((filled / total) * 100) : 0;
}
