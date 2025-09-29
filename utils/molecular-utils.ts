export const COMMON_DRUG_SMILES = {
  aspirin: "CC(=O)OC1=CC=CC=C1C(=O)O",
  ibuprofen: "CC(C)CC1=CC=C(C=C1)C(C)C(=O)O",
  caffeine: "CN1C=NC2=C1C(=O)N(C(=O)N2C)C",
  paracetamol: "CC(=O)NC1=CC=C(C=C1)O",
  morphine: "CN1CCC23C4C1CC5=C2C(=C(C=C5)O)OC3C(C=C4)O",
  penicillin: "CC1([C@@H](N2[C@H](S1)[C@@H](C2=O)NC(=O)CC3=CC=CC=C3)C(=O)O)C",
  warfarin: "CC(=O)CC(C1=CC=CC=C1)C2=C(C3=CC=CC=C3OC2=O)O",
  metformin: "CN(C)C(=N)NC(=N)N",
  insulin_glargine:
    "CCN(CC)CCNC(=O)[C@H](CC1=CC=CC=C1)NC(=O)[C@H](CC(C)C)NC(=O)[C@H](CCC(=O)N)NC(=O)[C@H](CCC(=O)O)NC(=O)[C@H](C)NC(=O)[C@H](CC(C)C)NC(=O)[C@H](CC(=O)N)NC(=O)[C@H](CO)NC(=O)[C@H](CC2=CC=C(C=C2)O)NC(=O)[C@H](CC(=O)O)NC(=O)[C@H](CO)NC(=O)[C@H]([C@@H](C)CC)NC(=O)[C@H](CC3=CC=CC=C3)NC(=O)[C@H](CC(=O)N)NC(=O)[C@H](C(C)C)NC(=O)[C@H](CC(=O)O)NC(=O)[C@H]([C@@H](C)O)NC(=O)[C@H](CCCNC(=N)N)NC(=O)[C@H](CC4=CC=CC=C4)NC(=O)[C@H]([C@@H](C)O)NC(=O)CNC(=O)[C@H](CCC(=O)N)NC(=O)CNC(=O)[C@H](CC(=O)N)NC(=O)[C@H](CC5=CC=C(C=C5)O)NC(=O)[C@H](CCCNC(=N)N)NC(=O)[C@H]([C@@H](C)CC)NC(=O)[C@H](CCCCN)NC(=O)[C@H]([C@@H](C)CC)NC(=O)[C@H](CC6=CNC7=CC=CC=C76)NC(=O)[C@H](CC8=CC=C(C=C8)O)NC(=O)[C@H](CO)NC(=O)[C@H](CC(C)C)NC(=O)[C@H](CC9=CC=CC=C9)NC(=O)[C@H](CCC(=O)O)NC(=O)[C@H](C)NC(=O)[C@H](CC(=O)N)NC(=O)[C@H](CC(=O)N)NC(=O)[C@H]([C@@H](C)O)NC(=O)[C@H](CC1=CNC2=CC=CC=C21)NC(=O)[C@H](CC(C)C)NC(=O)[C@H]([C@@H](C)CC)NC(=O)[C@H](CCCNC(=N)N)NC(=O)[C@@H]3CCCN3C(=O)[C@H](CCC(=O)N)NC(=O)[C@H](CCC(=O)N)NC(=O)[C@H](C(C)C)NC(=O)[C@H](CC(=O)O)NC(=O)CNC(=O)[C@H](CC4=CC=CC=C4)N",
};

export function validateSMILESFormat(smiles: string): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!smiles || smiles.trim().length === 0) {
    errors.push("SMILES string is empty");
    return { isValid: false, errors, warnings };
  }

  if (smiles.length > 1000) {
    warnings.push("SMILES string is very long (>1000 characters)");
  }

  const invalidChars = smiles.match(/[^A-Za-z0-9@[\]()=#+\-\\/.%:]/g);
  if (invalidChars) {
    errors.push(
      `Invalid characters found: ${[...new Set(invalidChars)].join(", ")}`,
    );
  }

  const openBrackets = (smiles.match(/\[/g) || []).length;
  const closeBrackets = (smiles.match(/\]/g) || []).length;
  if (openBrackets !== closeBrackets) {
    errors.push("Unbalanced square brackets");
  }

  const openParens = (smiles.match(/\(/g) || []).length;
  const closeParens = (smiles.match(/\)/g) || []).length;
  if (openParens !== closeParens) {
    errors.push("Unbalanced parentheses");
  }

  if (smiles.includes("..")) {
    errors.push("Double dots (..) are not valid in SMILES");
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

export function parseSMILESBatch(input: string): string[] {
  return input
    .split(/[\n,;]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

export function generateRandomSMILES(): string {
  const examples = Object.values(COMMON_DRUG_SMILES);
  return examples[Math.floor(Math.random() * examples.length)];
}

export function getMolecularWeightRange(mw: number): {
  category: "small" | "medium" | "large" | "very_large";
  description: string;
} {
  if (mw < 200) {
    return { category: "small", description: "Small molecule" };
  } else if (mw < 500) {
    return { category: "medium", description: "Medium-sized molecule" };
  } else if (mw < 800) {
    return { category: "large", description: "Large molecule" };
  } else {
    return { category: "very_large", description: "Very large molecule" };
  }
}

export function getLogPInterpretation(logp: number): {
  category: "hydrophilic" | "balanced" | "lipophilic" | "very_lipophilic";
  description: string;
  drugLikeness: "good" | "acceptable" | "poor";
} {
  if (logp < 0) {
    return {
      category: "hydrophilic",
      description: "Very water-loving",
      drugLikeness: "acceptable",
    };
  } else if (logp <= 3) {
    return {
      category: "balanced",
      description: "Good balance of water and fat solubility",
      drugLikeness: "good",
    };
  } else if (logp <= 5) {
    return {
      category: "lipophilic",
      description: "Fat-loving, may have absorption issues",
      drugLikeness: "acceptable",
    };
  } else {
    return {
      category: "very_lipophilic",
      description: "Very fat-loving, likely poor absorption",
      drugLikeness: "poor",
    };
  }
}

export function calculateDrugLikenessScore(descriptors: {
  molecular_weight: number;
  logp: number;
  num_h_donors: number;
  num_h_acceptors: number;
}): {
  score: number;
  grade: "A" | "B" | "C" | "D" | "F";
  issues: string[];
} {
  let score = 100;
  const issues: string[] = [];

  if (descriptors.molecular_weight > 500) {
    score -= 20;
    issues.push("Molecular weight > 500 Da");
  }

  if (descriptors.logp > 5) {
    score -= 20;
    issues.push("LogP > 5");
  }

  if (descriptors.num_h_donors > 5) {
    score -= 15;
    issues.push("H-bond donors > 5");
  }

  if (descriptors.num_h_acceptors > 10) {
    score -= 15;
    issues.push("H-bond acceptors > 10");
  }

  if (descriptors.molecular_weight < 150) {
    score -= 10;
    issues.push("Molecular weight too low");
  }

  if (descriptors.logp < -2) {
    score -= 10;
    issues.push("LogP too low");
  }

  let grade: "A" | "B" | "C" | "D" | "F";
  if (score >= 90) grade = "A";
  else if (score >= 80) grade = "B";
  else if (score >= 70) grade = "C";
  else if (score >= 60) grade = "D";
  else grade = "F";

  return { score: Math.max(0, score), grade, issues };
}

export function formatBindingAffinity(score: number): {
  interpretation: string;
  strength: "very_strong" | "strong" | "moderate" | "weak" | "very_weak";
  color: string;
} {
  if (score > 8) {
    return {
      interpretation: "Very strong binding (nanomolar range)",
      strength: "very_strong",
      color: "#10B981",
    };
  } else if (score > 6) {
    return {
      interpretation: "Strong binding (micromolar range)",
      strength: "strong",
      color: "#059669",
    };
  } else if (score > 4) {
    return {
      interpretation: "Moderate binding",
      strength: "moderate",
      color: "#F59E0B",
    };
  } else if (score > 2) {
    return {
      interpretation: "Weak binding",
      strength: "weak",
      color: "#EF4444",
    };
  } else {
    return {
      interpretation: "Very weak or no binding",
      strength: "very_weak",
      color: "#6B7280",
    };
  }
}

export function formatDockingScore(score: number): {
  interpretation: string;
  quality: "excellent" | "good" | "fair" | "poor";
  color: string;
} {
  const absScore = Math.abs(score);

  if (absScore > 8) {
    return {
      interpretation: "Excellent binding pose",
      quality: "excellent",
      color: "#10B981",
    };
  } else if (absScore > 6) {
    return {
      interpretation: "Good binding pose",
      quality: "good",
      color: "#059669",
    };
  } else if (absScore > 4) {
    return {
      interpretation: "Fair binding pose",
      quality: "fair",
      color: "#F59E0B",
    };
  } else {
    return {
      interpretation: "Poor binding pose",
      quality: "poor",
      color: "#EF4444",
    };
  }
}

export const MOLECULAR_TARGETS = {
  ace2: {
    name: "ACE-2",
    fullName: "Angiotensin-Converting Enzyme 2",
    description: "Key enzyme in cardiovascular regulation",
    diseases: ["COVID-19", "Hypertension", "Heart failure"],
  },
  cox2: {
    name: "COX-2",
    fullName: "Cyclooxygenase-2",
    description: "Inflammatory enzyme",
    diseases: ["Arthritis", "Pain", "Inflammation"],
  },
  hepg2: {
    name: "HepG2",
    fullName: "Hepatocellular carcinoma",
    description: "Liver cancer cell line",
    diseases: ["Liver cancer", "Hepatotoxicity"],
  },
};

export function getTargetInfo(targetName: string) {
  return (
    MOLECULAR_TARGETS[targetName as keyof typeof MOLECULAR_TARGETS] || {
      name: targetName.toUpperCase(),
      fullName: targetName,
      description: "Unknown target",
      diseases: [],
    }
  );
}
