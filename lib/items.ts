export const items = [
    {
        title: "BBBP",
        gif: "https://res.cloudinary.com/dvude7m7p/image/upload/v1728091897/DrugForge/qcttgx57dieseh2stckd.gif",
        description: "Predicts a drug's ability to cross the Blood-Brain Barrier (BBB), crucial for developing treatments targeting the central nervous system (CNS).",
        slug: "bbbp"
    },
    {
        title: "CYP3A4Predictor",
        gif: "https://res.cloudinary.com/dvude7m7p/image/upload/v1727855832/DrugForge/gp5zkyzu6yeerclllomf.gif",
        description: "Predicts a compound's effect on the CYP3A4 enzyme, crucial for understanding drug metabolism and potential drug-drug interactions",
        slug: "cyp3a4"
    },
    {
        title: "COX2",
        gif: "https://res.cloudinary.com/dvude7m7p/image/upload/v1728092338/DrugForge/vnfss3tcbt3v1ppanvnf.gif",
        description: "Evaluates how a drug inhibits the COX-2 enzyme, a key target in anti-inflammatory and pain-relief medications.",
        slug: "cox2"
    },
    {
        title: "HalfLife",
        gif: "https://res.cloudinary.com/dvude7m7p/image/upload/v1728092270/DrugForge/csmm0lnoesvfmhssti6z.gif",
        description: "Estimates the half-life of a drug, indicating how long it remains active in the body, helping design dosing schedules.",
        slug: "half-life"
    },
    {
        title: "ACE2",
        gif: "https://res.cloudinary.com/dvude7m7p/image/upload/v1727855098/DrugForge/ajlzbg8fldzkob1ynvrn.gif",
        description: "Evaluates the interaction between a drug and the ACE2 receptor, which is crucial for understanding its potential in treatments, especially for diseases like COVID-19.",
        slug: "ace2"
    },
    {
        title: "Toxicity",
        gif: "https://res.cloudinary.com/dvude7m7p/image/upload/v1728092539/DrugForge/higve50ze2juwqjkbyxk.gif",
        description: "Assesses the toxicity of a drug, helping identify potential risks and design safer treatments.",
        slug: "toxicity"
    }
]

type Item = typeof items[number]

export type { Item }