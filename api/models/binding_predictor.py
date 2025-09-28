"""
Drug-Target Binding Score Prediction Module
Uses deep learning models to predict binding affinity between drugs and targets
"""
import numpy as np
import pandas as pd
import pickle
import os
from typing import Dict, List, Optional, Tuple
import warnings
warnings.filterwarnings("ignore")

from .molecular_features import validate_smiles


class BindingScorePredictor:
    """Drug-Target Binding Score Prediction using DeepPurpose"""
    
    def __init__(self, model_dir: str = "models/binding"):
        self.model_dir = model_dir
        self.model = None
        
        # Ensure models directory exists
        os.makedirs(model_dir, exist_ok=True)
        
        # Default configuration
        self.drug_encoding = 'MPNN'
        self.target_encoding = 'CNN'
    
    def load_model(self) -> bool:
        """Load the trained binding score model"""
        model_path = os.path.join(self.model_dir, "binding_model.pkl")
        
        if os.path.exists(model_path):
            with open(model_path, 'rb') as f:
                self.model = pickle.load(f)
            return True
        return False
    
    def save_model(self, model):
        """Save the trained model"""
        model_path = os.path.join(self.model_dir, "binding_model.pkl")
        with open(model_path, 'wb') as f:
            pickle.dump(model, f)
    
    def train_model(self, X_drugs: List[str], X_targets: List[str], y: List[float]) -> Dict:
        """
        Train a binding score prediction model
        
        Args:
            X_drugs: List of drug SMILES strings
            X_targets: List of target protein sequences
            y: List of binding affinity scores
            
        Returns:
            Training metrics
        """
        try:
            from DeepPurpose import utils, DTI as models
            
            # Process data
            train, val, test = utils.data_process(
                X_drugs, X_targets, y,
                self.drug_encoding, self.target_encoding,
                split_method='random',
                frac=[0.7, 0.1, 0.2],
                random_seed=1
            )
            
            # Generate configuration
            config = utils.generate_config(
                drug_encoding=self.drug_encoding,
                target_encoding=self.target_encoding,
                cls_hidden_dims=[1024, 1024, 512],
                train_epoch=5,
                LR=0.001,
                batch_size=128,
                hidden_dim_drug=128,
                mpnn_hidden_size=128,
                mpnn_depth=3,
                cnn_target_filters=[32, 64, 96],
                cnn_target_kernels=[4, 8, 12]
            )
            
            # Initialize and train model
            model = models.model_initialize(**config)
            model.train(train, val, test)
            
            # Save model
            self.model = model
            self.save_model(model)
            
            return {
                'status': 'success',
                'message': 'Model trained successfully',
                'model_saved': True
            }
            
        except ImportError:
            return {
                'status': 'error',
                'message': 'DeepPurpose library not installed. Install with: pip install git+https://github.com/kexinhuang12345/DeepPurpose.git'
            }
        except Exception as e:
            return {
                'status': 'error',
                'message': f'Training failed: {str(e)}'
            }
    
    def predict_binding_score(self, drug_smiles: List[str], target_sequences: List[str]) -> List[Dict]:
        """
        Predict binding scores for drug-target pairs
        
        Args:
            drug_smiles: List of drug SMILES strings
            target_sequences: List of target protein sequences
            
        Returns:
            List of prediction results
        """
        if self.model is None:
            if not self.load_model():
                return [{
                    'error': 'No trained model available. Train a model first or provide pre-trained model.'
                }]
        
        results = []
        
        try:
            from DeepPurpose import utils
            
            for drug, target in zip(drug_smiles, target_sequences):
                if not validate_smiles(drug):
                    results.append({
                        'drug_smiles': drug,
                        'target_sequence': target[:50] + '...' if len(target) > 50 else target,
                        'valid': False,
                        'error': 'Invalid SMILES string'
                    })
                    continue
                
                # Prepare data for prediction
                X_pred = utils.data_process(
                    [drug], [target], [0],  # Dummy y value
                    self.drug_encoding, self.target_encoding,
                    split_method='no_split'
                )
                
                # Predict
                prediction = self.model.predict(X_pred)[0]
                
                # Interpret binding score
                if prediction > 8:
                    affinity_class = 'very_high'
                elif prediction > 6:
                    affinity_class = 'high'
                elif prediction > 4:
                    affinity_class = 'moderate'
                elif prediction > 2:
                    affinity_class = 'low'
                else:
                    affinity_class = 'very_low'
                
                # Calculate confidence score based on distance from neutral score (5)
                confidence_score = min(1.0, abs(prediction - 5) / 5)  # Scale to 0-1
                
                results.append({
                    'drug_smiles': drug,
                    'target_sequence': target[:50] + '...' if len(target) > 50 else target,
                    'valid': True,
                    'binding_score': float(prediction),
                    'affinity_class': affinity_class,
                    'confidence': float(confidence_score)
                })
                
        except ImportError:
            results.append({
                'error': 'DeepPurpose library not available for prediction'
            })
        except Exception as e:
            results.append({
                'error': f'Prediction failed: {str(e)}'
            })
        
        return results
    
    def predict_single_pair(self, drug_smiles: str, target_sequence: str) -> Dict:
        """Predict binding score for a single drug-target pair"""
        results = self.predict_binding_score([drug_smiles], [target_sequence])
        return results[0] if results else {'error': 'Prediction failed'}


# Simplified binding predictor using molecular descriptors (fallback)
class SimplifiedBindingPredictor:
    """Simplified binding prediction using molecular descriptors and basic ML"""
    
    def __init__(self):
        self.model = None
        self.is_trained = False
    
    def calculate_binding_features(self, drug_smiles: str, target_sequence: str) -> np.ndarray:
        """Calculate features for binding prediction"""
        from rdkit import Chem
        from rdkit.Chem import Descriptors
        
        mol = Chem.MolFromSmiles(drug_smiles)
        if mol is None:
            return np.zeros(10)  # Return zeros for invalid SMILES
        
        # Drug features
        features = [
            Descriptors.MolWt(mol),
            Descriptors.MolLogP(mol),
            Descriptors.NumHDonors(mol),
            Descriptors.NumHAcceptors(mol),
            Descriptors.TPSA(mol),
            Descriptors.NumRotatableBonds(mol),
            len(drug_smiles),  # SMILES length as complexity measure
            len(target_sequence),  # Target length
            target_sequence.count('K') + target_sequence.count('R'),  # Basic residues
            target_sequence.count('D') + target_sequence.count('E')   # Acidic residues
        ]
        
        return np.array(features)
    
    def predict_simplified_binding(self, drug_smiles: str, target_sequence: str) -> Dict:
        """Predict binding using simplified approach"""
        if not validate_smiles(drug_smiles):
            return {
                'drug_smiles': drug_smiles,
                'valid': False,
                'error': 'Invalid SMILES string'
            }
        
        features = self.calculate_binding_features(drug_smiles, target_sequence)
        
        # Simple heuristic scoring (placeholder for real model)
        mw_score = max(0, 1 - abs(features[0] - 400) / 400)  # Optimal MW around 400
        logp_score = max(0, 1 - abs(features[1] - 2) / 5)     # Optimal LogP around 2
        complexity_score = min(1, features[6] / 100)          # SMILES complexity
        
        estimated_score = (mw_score + logp_score + complexity_score) * 10 / 3
        
        # For simplified method, confidence is lower since it's heuristic-based
        confidence_score = 0.3  # Fixed low confidence for simplified method
        
        return {
            'drug_smiles': drug_smiles,
            'target_sequence': target_sequence[:50] + '...' if len(target_sequence) > 50 else target_sequence,
            'valid': True,
            'binding_score': float(estimated_score),
            'method': 'simplified_heuristic',
            'confidence': float(confidence_score),
            'note': 'This is a simplified prediction. Use DeepPurpose for accurate results.'
        }
