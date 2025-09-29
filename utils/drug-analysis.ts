import {
  type ADMETResult,
  type DrugLikenessResult,
  drugAPI,
  type MolecularDescriptorResult,
  type TargetResult,
} from "./api";

export interface ComprehensiveDrugAnalysis {
  smiles: string;
  valid: boolean;
  analysis?: {
    descriptors?: MolecularDescriptorResult;
    drugLikeness?: DrugLikenessResult;
    admet?: ADMETResult;
    targets?: TargetResult;
  };
  error?: string;
}

export async function quickDrugAnalysis(
  smiles: string,
): Promise<ComprehensiveDrugAnalysis> {
  try {
    const validation = await drugAPI.validateSMILES([smiles]);
    const isValid = validation.results[0]?.valid;

    if (!isValid) {
      return {
        smiles,
        valid: false,
        error: "Invalid SMILES string",
      };
    }

    const analysis: ComprehensiveDrugAnalysis["analysis"] = {};

    try {
      const descriptors = await drugAPI.getMolecularDescriptors([smiles]);
      analysis.descriptors = descriptors.results[0];
    } catch (error) {
      console.warn("Failed to get molecular descriptors:", error);
    }

    try {
      const drugLikeness = await drugAPI.analyzeDrugLikeness([smiles]);
      analysis.drugLikeness = drugLikeness.results[0];
    } catch (error) {
      console.warn("Failed to analyze drug-likeness:", error);
    }

    try {
      const admet = await drugAPI.predictADMET([smiles]);
      analysis.admet = admet.results[0];
    } catch (error) {
      console.warn("ADMET prediction not available:", error);
    }

    try {
      const targets = await drugAPI.getTargetProfile(smiles);
      analysis.targets = targets;
    } catch (error) {
      console.warn("Target prediction not available:", error);
    }

    return {
      smiles,
      valid: true,
      analysis,
    };
  } catch (error) {
    return {
      smiles,
      valid: false,
      error: error instanceof Error ? error.message : "Analysis failed",
    };
  }
}

export async function batchDrugAnalysis(
  smilesList: string[],
): Promise<ComprehensiveDrugAnalysis[]> {
  const results = await Promise.allSettled(
    smilesList.map((smiles) => quickDrugAnalysis(smiles)),
  );

  return results.map((result, index) => {
    if (result.status === "fulfilled") {
      return result.value;
    } else {
      return {
        smiles: smilesList[index],
        valid: false,
        error: "Analysis failed",
      };
    }
  });
}

export function formatMolecularWeight(mw: number): string {
  return `${mw.toFixed(2)} g/mol`;
}

export function formatLogP(logp: number): string {
  return logp.toFixed(2);
}

export function getDrugLikenessStatus(result: DrugLikenessResult): {
  status: "excellent" | "good" | "poor";
  message: string;
} {
  if (result.violations === 0) {
    return {
      status: "excellent",
      message: "Excellent drug-likeness (no violations)",
    };
  } else if (result.violations <= 1) {
    return {
      status: "good",
      message: "Good drug-likeness (1 violation allowed)",
    };
  } else {
    return {
      status: "poor",
      message: `Poor drug-likeness (${result.violations} violations)`,
    };
  }
}

export function getBBBPermeabilityStatus(result: ADMETResult): {
  status: "high" | "medium" | "low";
  message: string;
} | null {
  if (!result.bbbp) return null;

  const { permeable, probability, confidence } = result.bbbp;

  if (permeable && confidence === "high") {
    return {
      status: "high",
      message: `High BBB permeability (${(probability * 100).toFixed(1)}%)`,
    };
  } else if (permeable) {
    return {
      status: "medium",
      message: `Likely BBB permeable (${(probability * 100).toFixed(1)}%)`,
    };
  } else {
    return {
      status: "low",
      message: `Low BBB permeability (${(probability * 100).toFixed(1)}%)`,
    };
  }
}

export function getTargetActivitySummary(result: TargetResult): {
  activeCount: number;
  totalCount: number;
  topTargets: Array<{ name: string; probability: number }>;
} {
  if (!result.valid || !result.targets) {
    return { activeCount: 0, totalCount: 0, topTargets: [] };
  }

  const targets = Object.entries(result.targets)
    .filter(([, data]) => "active" in data)
    .map(([name, data]) => ({ name, ...data }));

  const activeTargets = targets.filter((t) => t.active);

  const topTargets = targets
    .sort((a, b) => b.probability - a.probability)
    .slice(0, 3)
    .map((t) => ({ name: t.name, probability: t.probability }));

  return {
    activeCount: activeTargets.length,
    totalCount: targets.length,
    topTargets,
  };
}

export interface VirtualScreeningFilters {
  drugLike?: boolean;
  bbbPermeable?: boolean;
  maxMolecularWeight?: number;
  minLogP?: number;
  maxLogP?: number;
}

export async function virtualScreeningPipeline(
  smilesList: string[],
  filters: VirtualScreeningFilters = {},
): Promise<{
  inputCount: number;
  validCount: number;
  filteredResults: ComprehensiveDrugAnalysis[];
  filterStats: {
    drugLike: number;
    bbbPermeable: number;
    molecularWeight: number;
    logP: number;
  };
}> {
  const analyses = await batchDrugAnalysis(smilesList);
  const validAnalyses = analyses.filter((a) => a.valid);

  let filteredResults = validAnalyses;
  const filterStats = {
    drugLike: 0,
    bbbPermeable: 0,
    molecularWeight: 0,
    logP: 0,
  };

  if (filters.drugLike) {
    filteredResults = filteredResults.filter((result) => {
      const drugLike = result.analysis?.drugLikeness?.drug_like;
      if (drugLike) filterStats.drugLike++;
      return drugLike;
    });
  }

  if (filters.bbbPermeable) {
    filteredResults = filteredResults.filter((result) => {
      const permeable = result.analysis?.admet?.bbbp?.permeable;
      if (permeable) filterStats.bbbPermeable++;
      return permeable;
    });
  }

  if (filters.maxMolecularWeight) {
    filteredResults = filteredResults.filter((result) => {
      const mw = result.analysis?.descriptors?.descriptors?.molecular_weight;
      const passes = mw ? mw <= filters.maxMolecularWeight! : false;
      if (passes) filterStats.molecularWeight++;
      return passes;
    });
  }

  if (filters.minLogP !== undefined || filters.maxLogP !== undefined) {
    filteredResults = filteredResults.filter((result) => {
      const logp = result.analysis?.descriptors?.descriptors?.logp;
      if (!logp) return false;

      let passes = true;
      if (filters.minLogP !== undefined)
        passes = passes && logp >= filters.minLogP;
      if (filters.maxLogP !== undefined)
        passes = passes && logp <= filters.maxLogP;

      if (passes) filterStats.logP++;
      return passes;
    });
  }

  return {
    inputCount: smilesList.length,
    validCount: validAnalyses.length,
    filteredResults,
    filterStats,
  };
}
