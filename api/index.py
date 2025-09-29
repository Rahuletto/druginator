from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any, Tuple
import uvicorn
import os
import tempfile

from models import (
    ADMETPredictor,
    TargetIdentificationPredictor,
    BindingScorePredictor,
    SimplifiedBindingPredictor,
    MolecularDocker,
    validate_smiles,
    calculate_molecular_descriptors,
    lipinski_rule_of_five
)

app = FastAPI(
    title="Druginator API",
    description="Comprehensive Drug Discovery API with ML capabilities",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

admet_predictor = ADMETPredictor()
target_predictor = TargetIdentificationPredictor()
binding_predictor = BindingScorePredictor()
simplified_binding_predictor = SimplifiedBindingPredictor()
molecular_docker = MolecularDocker()
class HealthResponse(BaseModel):
    status: str
    message: str

class SMILESInput(BaseModel):
    smiles: List[str] = Field(..., description="List of SMILES strings")

class SingleSMILESInput(BaseModel):
    smiles: str = Field(..., description="Single SMILES string")

class BindingPredictionInput(BaseModel):
    drug_smiles: List[str] = Field(..., description="List of drug SMILES strings")
    target_sequences: List[str] = Field(..., description="List of target protein sequences")

class DockingInput(BaseModel):
    smiles: List[str] = Field(..., description="List of SMILES strings to dock")
    receptor_path: str = Field(..., description="Path to receptor PDB file")
    center_x: float = Field(..., description="Binding site center X coordinate")
    center_y: float = Field(..., description="Binding site center Y coordinate")
    center_z: float = Field(..., description="Binding site center Z coordinate")
    max_compounds: int = Field(default=10, description="Maximum compounds to dock")

class ADMETPropertiesInput(BaseModel):
    smiles: List[str] = Field(..., description="List of SMILES strings")
    properties: List[str] = Field(default=["bbbp"], description="ADMET properties to predict")

class TargetPredictionInput(BaseModel):
    smiles: List[str] = Field(..., description="List of SMILES strings")
    targets: Optional[List[str]] = Field(default=None, description="Target names to predict")


@app.get("/")
async def root():
    return {
        "message": "Welcome to Druginator API",
        "version": "2.0.0",
        "features": [
            "Molecular validation and descriptors",
            "ADMET properties prediction",
            "Target identification",
            "Drug-target binding prediction",
            "Molecular docking",
            "Drug-likeness analysis"
        ]
    }

@app.get("/health", response_model=HealthResponse)
async def health_check():
    return HealthResponse(status="healthy", message="API is running")

@app.post("/molecules/validate")
async def validate_molecules(input_data: SMILESInput):
    results = []
    for smiles in input_data.smiles:
        results.append({
            "smiles": smiles,
            "valid": validate_smiles(smiles)
        })
    return {"results": results}


@app.post("/molecules/descriptors")
async def get_molecular_descriptors(input_data: SMILESInput):
    results = []
    for smiles in input_data.smiles:
        descriptors = calculate_molecular_descriptors(smiles)
        results.append({
            "smiles": smiles,
            "valid": bool(descriptors),
            "descriptors": descriptors
        })
    return {"results": results}


@app.post("/molecules/drug-likeness")
async def analyze_drug_likeness(input_data: SMILESInput):
    results = []
    for smiles in input_data.smiles:
        analysis = lipinski_rule_of_five(smiles)
        results.append(analysis)
    return {"results": results}


@app.post("/admet/predict")
async def predict_admet_properties(input_data: ADMETPropertiesInput):
    try:
        results = admet_predictor.predict_multiple_properties(
            input_data.smiles,
            input_data.properties
        )
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/admet/bbbp")
async def predict_blood_brain_barrier(input_data: SMILESInput):
    try:
        results = admet_predictor.predict_bbbp(input_data.smiles)
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/admet/train-bbbp")
async def train_bbbp_model():
    try:
        results = admet_predictor.train_bbbp_model()
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/admet/toxicity")
async def predict_toxicity(input_data: SMILESInput):
    try:
        results = admet_predictor.predict_toxicity(input_data.smiles)
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/admet/train-toxicity")
async def train_toxicity_model():
    try:
        results = admet_predictor.train_toxicity_model()
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/targets/predict")
async def predict_target_activity(input_data: TargetPredictionInput):
    try:
        results = target_predictor.predict_multiple_targets(
            input_data.smiles,
            input_data.targets
        )
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/targets/profile")
async def get_target_profile(input_data: SingleSMILESInput):
    try:
        result = target_predictor.get_target_profile(input_data.smiles)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/targets/available")
async def get_available_targets():
    return {
        "available_targets": target_predictor.available_targets,
        "loaded_models": list(target_predictor.models.keys())
    }


@app.post("/binding/predict")
async def predict_binding_scores(input_data: BindingPredictionInput):
    try:
        results = binding_predictor.predict_binding_score(
            input_data.drug_smiles,
            input_data.target_sequences
        )
        return {"results": results}
    except Exception as e:
        results = []
        for drug, target in zip(input_data.drug_smiles, input_data.target_sequences):
            result = simplified_binding_predictor.predict_simplified_binding(drug, target)
            results.append(result)
        return {"results": results, "method": "simplified"}


@app.post("/binding/predict-simple")
async def predict_binding_scores_simple(input_data: BindingPredictionInput):
    results = []
    for drug, target in zip(input_data.drug_smiles, input_data.target_sequences):
        result = simplified_binding_predictor.predict_simplified_binding(drug, target)
        results.append(result)
    return {"results": results}


@app.post("/docking/dock")
async def dock_molecules(input_data: DockingInput):
    try:
        center = (input_data.center_x, input_data.center_y, input_data.center_z)
        results = molecular_docker.virtual_screening(
            input_data.smiles,
            input_data.receptor_path,
            center,
            input_data.max_compounds
        )
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/docking/analyze-binding-site")
async def analyze_binding_site(receptor_path: str):
    try:
        result = molecular_docker.analyze_binding_site(receptor_path)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/docking/check-dependencies")
async def check_docking_dependencies():
    return molecular_docker.check_dependencies()


@app.get("/models/status")
async def get_models_status():
    return {
        "admet_models": list(admet_predictor.models.keys()),
        "target_models": list(target_predictor.models.keys()),
        "binding_model_loaded": binding_predictor.model is not None,
        "docking_dependencies": molecular_docker.check_dependencies()
    }


@app.post("/upload/receptor")
async def upload_receptor_file(file: UploadFile = File(...)):
    if not file.filename.endswith('.pdb'):
        raise HTTPException(status_code=400, detail="Only PDB files are supported")

    temp_path = os.path.join(tempfile.gettempdir(), file.filename)

    with open(temp_path, "wb") as buffer:
        content = await file.read()
        buffer.write(content)

    analysis = molecular_docker.analyze_binding_site(temp_path)

    return {
        "filename": file.filename,
        "path": temp_path,
        "analysis": analysis
    }

@app.post("/models/train-target")
async def train_target_model(target_name: str, dataset_file: UploadFile = File(...)):
    if not dataset_file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are supported")

    try:
        temp_path = os.path.join(tempfile.gettempdir(), dataset_file.filename)

        with open(temp_path, "wb") as buffer:
            content = await dataset_file.read()
            buffer.write(content)

        result = target_predictor.train_target_model(target_name, temp_path)

        os.remove(temp_path)

        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/models/train-binding")
async def train_binding_model(
    drug_smiles: List[str],
    target_sequences: List[str],
    binding_scores: List[float]
):
    try:
        if len(drug_smiles) != len(target_sequences) or len(drug_smiles) != len(binding_scores):
            raise HTTPException(status_code=400, detail="All input lists must have the same length")

        result = binding_predictor.train_model(drug_smiles, target_sequences, binding_scores)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
