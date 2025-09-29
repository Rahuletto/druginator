import { useCallback, useEffect, useState } from "react";
import { drugAPI } from "./api";
import type { ComprehensiveDrugAnalysis } from "./drug-analysis";
import { batchDrugAnalysis, quickDrugAnalysis } from "./drug-analysis";

export function useAPIHealth() {
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const checkHealth = useCallback(async () => {
    try {
      setIsLoading(true);
      const health = await drugAPI.healthCheck();
      setIsHealthy(health.status === "healthy");
    } catch (error) {
      setIsHealthy(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
  }, [checkHealth]);

  return { isHealthy, isLoading, checkHealth };
}

export function useDrugAnalysis() {
  const [analyses, setAnalyses] = useState<ComprehensiveDrugAnalysis[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const analyzeSingle = useCallback(async (smiles: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const analysis = await quickDrugAnalysis(smiles);
      setAnalyses((prev) => {
        const existing = prev.findIndex((a) => a.smiles === smiles);
        if (existing >= 0) {
          const updated = [...prev];
          updated[existing] = analysis;
          return updated;
        }
        return [...prev, analysis];
      });

      return analysis;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Analysis failed";
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const analyzeBatch = useCallback(async (smilesList: string[]) => {
    try {
      setIsLoading(true);
      setError(null);

      const results = await batchDrugAnalysis(smilesList);
      setAnalyses(results);

      return results;
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Batch analysis failed";
      setError(errorMessage);
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearAnalyses = useCallback(() => {
    setAnalyses([]);
    setError(null);
  }, []);

  const removeAnalysis = useCallback((smiles: string) => {
    setAnalyses((prev) => prev.filter((a) => a.smiles !== smiles));
  }, []);

  return {
    analyses,
    isLoading,
    error,
    analyzeSingle,
    analyzeBatch,
    clearAnalyses,
    removeAnalysis,
  };
}

export function useSMILESValidation() {
  const [validationResults, setValidationResults] = useState<
    Record<string, boolean>
  >({});
  const [isValidating, setIsValidating] = useState(false);

  const validateSMILES = useCallback(async (smiles: string[]) => {
    try {
      setIsValidating(true);
      const response = await drugAPI.validateSMILES(smiles);

      const results: Record<string, boolean> = {};
      response.results.forEach((result) => {
        results[result.smiles] = result.valid;
      });

      setValidationResults((prev) => ({ ...prev, ...results }));
      return results;
    } catch (error) {
      console.error("SMILES validation failed:", error);
      return {};
    } finally {
      setIsValidating(false);
    }
  }, []);

  const isValid = useCallback(
    (smiles: string) => {
      return validationResults[smiles] ?? null;
    },
    [validationResults],
  );

  return { validateSMILES, isValid, isValidating, validationResults };
}

export function useADMETModels() {
  const [isTraining, setIsTraining] = useState(false);
  const [trainedModels, setTrainedModels] = useState<string[]>([]);

  const trainBBBPModel = useCallback(async () => {
    try {
      setIsTraining(true);
      const result = await drugAPI.trainBBBPModel();

      if (result.model_saved) {
        setTrainedModels((prev) => [
          ...prev.filter((m) => m !== "bbbp"),
          "bbbp",
        ]);
      }

      return result;
    } catch (error) {
      console.error("BBBP model training failed:", error);
      throw error;
    } finally {
      setIsTraining(false);
    }
  }, []);

  const checkModelStatus = useCallback(async () => {
    try {
      const status = await drugAPI.getModelsStatus();
      setTrainedModels(status.admet_models);
      return status;
    } catch (error) {
      console.error("Failed to check model status:", error);
      return null;
    }
  }, []);

  useEffect(() => {
    checkModelStatus();
  }, [checkModelStatus]);

  return {
    isTraining,
    trainedModels,
    trainBBBPModel,
    checkModelStatus,
  };
}

export function useTargetPrediction() {
  const [availableTargets, setAvailableTargets] = useState<string[]>([]);
  const [loadedModels, setLoadedModels] = useState<string[]>([]);

  const getAvailableTargets = useCallback(async () => {
    try {
      const response = await drugAPI.getAvailableTargets();
      setAvailableTargets(response.available_targets);
      setLoadedModels(response.loaded_models);
      return response;
    } catch (error) {
      console.error("Failed to get available targets:", error);
      return { available_targets: [], loaded_models: [] };
    }
  }, []);

  useEffect(() => {
    getAvailableTargets();
  }, [getAvailableTargets]);

  return {
    availableTargets,
    loadedModels,
    getAvailableTargets,
  };
}

export function useMolecularDocking() {
  const [dependencies, setDependencies] = useState<Record<string, boolean>>({});
  const [isChecking, setIsChecking] = useState(false);
  const [isDocking, setIsDocking] = useState(false);

  const checkDependencies = useCallback(async () => {
    try {
      setIsChecking(true);
      const deps = await drugAPI.checkDockingDependencies();
      setDependencies(deps);
      return deps;
    } catch (error) {
      console.error("Failed to check docking dependencies:", error);
      return {};
    } finally {
      setIsChecking(false);
    }
  }, []);

  const dockMolecules = useCallback(
    async (
      smiles: string[],
      receptorPath: string,
      center: { x: number; y: number; z: number },
      maxCompounds: number = 10,
    ) => {
      try {
        setIsDocking(true);
        const results = await drugAPI.dockMolecules(
          smiles,
          receptorPath,
          center,
          maxCompounds,
        );
        return results;
      } catch (error) {
        console.error("Molecular docking failed:", error);
        throw error;
      } finally {
        setIsDocking(false);
      }
    },
    [],
  );

  useEffect(() => {
    checkDependencies();
  }, [checkDependencies]);

  return {
    dependencies,
    isChecking,
    isDocking,
    checkDependencies,
    dockMolecules,
  };
}

export function useFileUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<
    Array<{
      filename: string;
      path: string;
      analysis?: any;
    }>
  >([]);

  const uploadReceptorFile = useCallback(async (file: File) => {
    try {
      setIsUploading(true);
      const result = await drugAPI.uploadReceptorFile(file);

      setUploadedFiles((prev) => [...prev, result]);
      return result;
    } catch (error) {
      console.error("File upload failed:", error);
      throw error;
    } finally {
      setIsUploading(false);
    }
  }, []);

  const removeUploadedFile = useCallback((filename: string) => {
    setUploadedFiles((prev) => prev.filter((f) => f.filename !== filename));
  }, []);

  return {
    isUploading,
    uploadedFiles,
    uploadReceptorFile,
    removeUploadedFile,
  };
}
