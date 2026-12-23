/** Wording and choices for audience totals and ads. Interests live in the database (interest_options). */

/** People active in a 30-day window that we're aiming for. Shown as progress on the team's audience page. */
export const ACTIVE_GOAL = 1_000_000;

export const AGE_BANDS = ["18-24", "25-34", "35-44", "45-54", "55-64", "65+"].map((v) => ({ value: v, label: v.replace("-", " to ").replace("65+", "65 and over") }));

export const GENDERS = [
  { value: "woman", label: "Woman", many: "Women" },
  { value: "man", label: "Man", many: "Men" },
  { value: "non-binary", label: "Non-binary", many: "Non-binary people" },
  { value: "another", label: "Another gender", many: "Another gender" },
];

/** Our own advertising policy, not a statement of any country's law. */
export const AD_POLICY = {
  welcome: ["Everyday products and services for adults and families", "Local and online businesses, events and courses", "Charities, community groups and public information"],
  never: [
    "Medicines, supplements, treatments, cures or weight loss",
    "Infant formula, bottles or teats",
    "Alcohol, vaping, tobacco or gambling",
    "Loans, crypto or get-rich offers",
    "Politics, adult content or anything aimed at children",
    "Ads that pretend to be a member’s post",
  ],
};
