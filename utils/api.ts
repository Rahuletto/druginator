const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface SMILESValidationResult {
  smiles: string;
  valid: boolean;
}

export interface MolecularDescriptor {
  molecular_weight: number;
  logp: number;
  num_h_donors: number;
  num_h_acceptors: number;
  tpsa: number;
  num_rotatable_bonds: number;
  num_aromatic_rings: number;
  num_rings: number;
}

export interface MolecularDescriptorResult {
  smiles: string;
  valid: boolean;
  descriptors: MolecularDescriptor;
}

export interface DrugLikenessRule {
  value: number;
  pass: boolean;
}

export interface DrugLikenessResult {
  smiles: string;
  valid: boolean;
  violations: number;
  drug_like: boolean;
  rules: {
    molecular_weight: DrugLikenessRule;
    logp: DrugLikenessRule;
    h_bond_donors: DrugLikenessRule;
    h_bond_acceptors: DrugLikenessRule;
  };
}

export interface ADMETResult {
  smiles: string;
  valid: boolean;
  bbbp?: {
    permeable: boolean;
    probability: number;
    confidence: string;
  };
}

export interface TargetResult {
  smiles: string;
  valid: boolean;
  targets: Record<
    string,
    {
      active: boolean;
      probability: number;
      confidence: string;
    }
  >;
  summary?: {
    total_targets_tested: number;
    active_targets: string[];
    num_active_targets: number;
    average_probability: number;
    promiscuity_score: number;
  };
}

export interface BindingResult {
  drug_smiles: string;
  target_sequence: string;
  valid: boolean;
  binding_score: number;
  affinity_class?: string;
  confidence: string;
  method?: string;
}

export interface DockingResult {
  smiles: string;
  success: boolean;
  docking_scores?: number[];
  best_score?: number;
  num_poses?: number;
  error?: string;
}

class DrugDiscoveryAPI {
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;

    const config: RequestInit = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);

      if (!response.ok) {
        throw new Error(
          `API request failed: ${response.status} ${response.statusText}`,
        );
      }

      return await response.json();
    } catch (error) {
      console.error(`API request to ${endpoint} failed:`, error);
      throw error;
    }
  }

  async healthCheck(): Promise<{ status: string; message: string }> {
    return this.request("/health");
  }

  async getApiInfo(): Promise<{
    message: string;
    version: string;
    features: string[];
  }> {
    return this.request("/");
  }

  async getModelsStatus(): Promise<{
    admet_models: string[];
    target_models: string[];
    binding_model_loaded: boolean;
    docking_dependencies: Record<string, boolean>;
  }> {
    return this.request("/models/status");
  }

  async validateSMILES(
    smiles: string[],
  ): Promise<{ results: SMILESValidationResult[] }> {
    return this.request("/molecules/validate", {
      method: "POST",
      body: JSON.stringify({ smiles }),
    });
  }

  async getMolecularDescriptors(
    smiles: string[],
  ): Promise<{ results: MolecularDescriptorResult[] }> {
    return this.request("/molecules/descriptors", {
      method: "POST",
      body: JSON.stringify({ smiles }),
    });
  }

  async analyzeDrugLikeness(
    smiles: string[],
  ): Promise<{ results: DrugLikenessResult[] }> {
    return this.request("/molecules/drug-likeness", {
      method: "POST",
      body: JSON.stringify({ smiles }),
    });
  }

  async predictADMET(
    smiles: string[],
    properties: string[] = ["bbbp"],
  ): Promise<{ results: ADMETResult[] }> {
    return this.request("/admet/predict", {
      method: "POST",
      body: JSON.stringify({ smiles, properties }),
    });
  }

  async predictBloodBrainBarrier(
    smiles: string[],
  ): Promise<{ results: ADMETResult[] }> {
    return this.request("/admet/bbbp", {
      method: "POST",
      body: JSON.stringify({ smiles }),
    });
  }

  async trainBBBPModel(): Promise<{
    property: string;
    train_auc: number;
    test_auc: number;
    model_saved: boolean;
  }> {
    return this.request("/admet/train-bbbp", {
      method: "POST",
    });
  }

  async predictToxicity(smiles: string[]): Promise<{ results: any[] }> {
    return this.request("/admet/toxicity", {
      method: "POST",
      body: JSON.stringify({ smiles }),
    });
  }

  async trainToxicityModel(): Promise<{
    property: string;
    train_auc: number;
    test_auc: number;
    model_saved: boolean;
  }> {
    return this.request("/admet/train-toxicity", {
      method: "POST",
    });
  }

  async predictTargetActivity(
    smiles: string[],
    targets?: string[],
  ): Promise<{ results: TargetResult[] }> {
    const body: any = { smiles };
    if (targets) body.targets = targets;

    return this.request("/targets/predict", {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  async getTargetProfile(smiles: string): Promise<TargetResult> {
    return this.request("/targets/profile", {
      method: "POST",
      body: JSON.stringify({ smiles }),
    });
  }

  async getAvailableTargets(): Promise<{
    available_targets: string[];
    loaded_models: string[];
  }> {
    return this.request("/targets/available");
  }

  async predictBindingScores(
    drugSmiles: string[],
    targetSequences: string[],
  ): Promise<{ results: BindingResult[]; method?: string }> {
    return this.request("/binding/predict", {
      method: "POST",
      body: JSON.stringify({
        drug_smiles: drugSmiles,
        target_sequences: targetSequences,
      }),
    });
  }

  async predictBindingScoresSimple(
    drugSmiles: string[],
    targetSequences: string[],
  ): Promise<{ results: BindingResult[] }> {
    return this.request("/binding/predict-simple", {
      method: "POST",
      body: JSON.stringify({
        drug_smiles: drugSmiles,
        target_sequences: targetSequences,
      }),
    });
  }

  async dockMolecules(
    smiles: string[],
    receptorPath: string,
    center: { x: number; y: number; z: number },
    maxCompounds: number = 10,
  ): Promise<{ results: DockingResult[] }> {
    return this.request("/docking/dock", {
      method: "POST",
      body: JSON.stringify({
        smiles,
        receptor_path: receptorPath,
        center_x: center.x,
        center_y: center.y,
        center_z: center.z,
        max_compounds: maxCompounds,
      }),
    });
  }

  async analyzeBindingSite(receptorPath: string): Promise<{
    success: boolean;
    receptor_path: string;
    num_atoms: number;
    num_heteroatoms: number;
    suggested_center?: number[];
    has_ligands: boolean;
    error?: string;
  }> {
    return this.request("/docking/analyze-binding-site", {
      method: "POST",
      body: JSON.stringify({ receptor_path: receptorPath }),
    });
  }

  async checkDockingDependencies(): Promise<Record<string, boolean>> {
    return this.request("/docking/check-dependencies");
  }

  async uploadReceptorFile(file: File): Promise<{
    filename: string;
    path: string;
    analysis: any;
  }> {
    const formData = new FormData();
    formData.append("file", file);

    return this.request("/upload/receptor", {
      method: "POST",
      body: formData,
      headers: {},
    });
  }

  async trainTargetModel(
    targetName: string,
    datasetFile: File,
  ): Promise<{
    target: string;
    best_params: any;
    train_auc: number;
    test_auc: number;
    train_accuracy: number;
    test_accuracy: number;
    model_saved: boolean;
  }> {
    const formData = new FormData();
    formData.append("dataset_file", datasetFile);

    return this.request(`/models/train-target?target_name=${targetName}`, {
      method: "POST",
      body: formData,
      headers: {},
    });
  }

  async trainBindingModel(
    drugSmiles: string[],
    targetSequences: string[],
    bindingScores: number[],
  ): Promise<{
    status: string;
    message: string;
    model_saved: boolean;
  }> {
    return this.request("/models/train-binding", {
      method: "POST",
      body: JSON.stringify({
        drug_smiles: drugSmiles,
        target_sequences: targetSequences,
        binding_scores: bindingScores,
      }),
    });
  }
}

export const drugAPI = new DrugDiscoveryAPI();
