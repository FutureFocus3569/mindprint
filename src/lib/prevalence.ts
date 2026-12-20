/**
 * "You're not alone" figures. Research estimates only, each with its source,
 * until Mindprint has enough members to show its own numbers.
 */
export type Prevalence = { figure: string; detail: string; source: string; url: string };

export const PREVALENCE: Record<string, Prevalence> = {
  aphantasia: {
    figure: "About 1 in 40 people",
    detail: "have little or no visual imagery.",
    source: "Zeman and colleagues, Cortex, 2020",
    url: "https://medicine-vet-medicine.ed.ac.uk/sites/default/files/2025-10/Research%20article%20-%20Zeman%20et%20al%20-%20Cortex%20-%202020.pdf",
  },
  synesthesia: {
    figure: "About 1 in 23 people",
    detail: "experience some form of synesthesia.",
    source: "Simner and colleagues, Perception, 2006",
    url: "https://www.frontiersin.org/articles/10.3389/fpsyg.2013.00776/full",
  },
  adhd: {
    figure: "About 1 in 40 adults",
    detail: "have ADHD that continued from childhood, and more have ADHD traits.",
    source: "Song and colleagues, Journal of Global Health, 2021",
    url: "https://doi.org/10.7189/jogh.11.04009",
  },
  autism: {
    figure: "About 1 in 127 people",
    detail: "worldwide are autistic, and many more are never diagnosed.",
    source: "World Health Organization, 2025",
    url: "https://www.who.int/news-room/fact-sheets/detail/autism-spectrum-disorders",
  },
};
