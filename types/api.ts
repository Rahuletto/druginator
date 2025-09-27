// API Response Types based on Python FastAPI models

export interface HealthResponse {
  status: string
  message: string
}

export interface ValidationResult {
  smiles: string
  valid: boolean
}

export interface MolecularDescriptors {
  smiles: string
  valid: boolean
  descriptors: {
    molecular_weight?: number
    logp?: number
    hbd?: number // Hydrogen bond donors
    hba?: number // Hydrogen bond acceptors
    tpsa?: number // Topological polar surface area
    rotatable_bonds?: number
    aromatic_rings?: number
    [key: string]: any
  } | null
}

export interface DrugLikenessAnalysis {
  smiles: string
  valid: boolean
  molecular_weight: number
  logp: number
  hbd: number
  hba: number
  passes_lipinski: boolean
  violations: string[]
  drug_likeness_score: number
}

export interface ADMETResult {
  smiles: string
  property: string
  prediction: number | boolean
  probability?: number
  confidence?: number
}

export interface BBBPResult {
  smiles: string
  prediction: boolean
  probability: number
  confidence: number
}

export interface TargetPredictionResult {
  smiles: string
  target: string
  prediction: number | boolean
  probability?: number
  confidence?: number
  activity_class?: string
}

export interface TargetProfile {
  smiles: string
  target_predictions: TargetPredictionResult[]
  most_likely_targets: string[]
  confidence_scores: Record<string, number>
}

export interface BindingPredictionResult {
  drug_smiles: string
  target_sequence: string
  binding_score: number
  confidence: number
  method: string
}

export interface DockingResult {
  smiles: string
  binding_affinity: number
  pose_score: number
  ligand_efficiency: number
  molecular_weight: number
  rank: number
}

export interface BindingSiteAnalysis {
  center_coordinates: [number, number, number]
  volume: number
  surface_area: number
  hydrophobic_residues: string[]
  polar_residues: string[]
  charged_residues: string[]
  druggability_score: number
}

export interface ModelStatus {
  admet_models: string[]
  target_models: string[]
  binding_model_loaded: boolean
  docking_dependencies: {
    rdkit_available: boolean
    openeye_available: boolean
    autodock_available: boolean
  }
}

// API Request Types
export interface SMILESInput {
  smiles: string[]
}

export interface SingleSMILESInput {
  smiles: string
}

export interface BindingPredictionInput {
  drug_smiles: string[]
  target_sequences: string[]
}

export interface DockingInput {
  smiles: string[]
  receptor_path: string
  center_x: number
  center_y: number
  center_z: number
  max_compounds: number
}

export interface ADMETPropertiesInput {
  smiles: string[]
  properties: string[]
}

export interface TargetPredictionInput {
  smiles: string[]
  targets?: string[]
}

// Generic API Response Wrapper
export interface APIResponse<T> {
  results: T[]
  method?: string
  error?: string
}

// Specific response types
export type ValidationResponse = APIResponse<ValidationResult>
export type MolecularDescriptorsResponse = APIResponse<MolecularDescriptors>
export type DrugLikenessResponse = APIResponse<DrugLikenessAnalysis>
export type ADMETResponse = APIResponse<ADMETResult>
export type BBBPResponse = APIResponse<BBBPResult>
export type TargetPredictionResponse = APIResponse<TargetPredictionResult>
export type BindingPredictionResponse = APIResponse<BindingPredictionResult>
export type DockingResponse = APIResponse<DockingResult>

// Available targets and properties
export interface AvailableTargets {
  available_targets: string[]
  loaded_models: string[]
}

// Upload response
export interface ReceptorUploadResponse {
  filename: string
  path: string
  analysis: BindingSiteAnalysis
}

// Training response
export interface TrainingResult {
  success: boolean
  message: string
  model_path?: string
  performance_metrics?: {
    accuracy?: number
    precision?: number
    recall?: number
    f1_score?: number
    rmse?: number
    r2_score?: number
  }
}
