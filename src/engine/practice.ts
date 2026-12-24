// Practice-value notices shown on screens, reports, and printed papers.
// Kept in one file so every disclosure matches and stays short.
export const PV = {
  approval: "Approval positions and limits are practice values. The guide does not give them.",
  nine: "Transaction types that start with 9 are practice codes. The guide shows no code for them.",
  coworker: "Coworker checks and answers are practice rules. They are not part of Rhapsody.",
  tax: "Service 10% and tax 10% are practice values.",
  gl: "The default accounts are practice values. Each hotel has its own accounts.",
  report: "This report uses practice values. The guide does not give the calculation.",
  statement: "Statement import is a practice tool. It is not in the guide.",
  cash: "Cash Basis is a practice name. The guide uses Payment Term and Outlet Charge.",
  due: "The due date check is a practice rule.",
  budget: "The budget names are practice values.",
} as const;
export type PVKey = keyof typeof PV;
