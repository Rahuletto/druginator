"""
ADMET Properties Prediction Module
Predicts Absorption, Distribution, Metabolism, Excretion, and Toxicity properties
"""
import numpy as np
import pandas as pd
import pickle
import os
from typing import Dict, List, Optional
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score

from .molecular_features import ECFPFeaturizer, validate_smiles


class ADMETPredictor:
    """ADMET Properties Prediction using machine learning models"""
    
    def __init__(self, model_dir: str = "models/admet"):
        self.model_dir = model_dir
        self.models = {}
        self.featurizer = ECFPFeaturizer(radius=2, length=1024, smiles_col='Drug')
        
        # Ensure models directory exists
        os.makedirs(model_dir, exist_ok=True)
    
    def load_model(self, property_name: str) -> bool:
        """Load a trained model for a specific ADMET property"""
        model_path = os.path.join(self.model_dir, f"{property_name}_model.pkl")
        
        if os.path.exists(model_path):
            with open(model_path, 'rb') as f:
                self.models[property_name] = pickle.load(f)
            return True
        return False
    
    def save_model(self, property_name: str, model):
        """Save a trained model"""
        model_path = os.path.join(self.model_dir, f"{property_name}_model.pkl")
        with open(model_path, 'wb') as f:
            pickle.dump(model, f)
    
    def train_bbbp_model(self, training_data: Optional[pd.DataFrame] = None) -> Dict:
        """
        Train Blood-Brain Barrier Permeability prediction model
        
        Args:
            training_data: Optional custom training data. If None, uses TDC dataset
            
        Returns:
            Training metrics
        """
        if training_data is None:
            # Use TDC dataset
            try:
                from tdc.single_pred.adme import ADME
                data = ADME('bbb_martins')
                split = data.get_split(method='scaffold')
                
                # Combine train and valid for training, use test for evaluation
                train_df = pd.concat([split['train'], split['valid']])
                test_df = split['test']
                
            except ImportError:
                raise ImportError("TDC library is required. Install with: pip install PyTDC")
        else:
            # Use custom data
            from sklearn.model_selection import train_test_split
            train_df, test_df = train_test_split(training_data, test_size=0.2, random_state=42)
        
        # Featurize data
        X_train, _ = self.featurizer(train_df)
        y_train = train_df['Y'].values
        X_test, _ = self.featurizer(test_df)
        y_test = test_df['Y'].values
        
        # Train Random Forest model
        model = RandomForestClassifier(
            n_estimators=150,
            random_state=42,
            n_jobs=-1
        )
        
        model.fit(X_train, y_train)
        
        # Evaluate
        train_pred = model.predict_proba(X_train)[:, 1]
        test_pred = model.predict_proba(X_test)[:, 1]
        
        train_auc = roc_auc_score(y_train, train_pred)
        test_auc = roc_auc_score(y_test, test_pred)
        
        # Save model
        self.models['bbbp'] = model
        self.save_model('bbbp', model)
        
        return {
            'property': 'bbbp',
            'train_auc': train_auc,
            'test_auc': test_auc,
            'model_saved': True
        }
    
    def predict_bbbp(self, smiles_list: List[str]) -> List[Dict]:
        """Predict Blood-Brain Barrier Permeability"""
        if 'bbbp' not in self.models:
            if not self.load_model('bbbp'):
                raise ValueError("BBBP model not found. Train the model first.")
        
        results = []
        for smiles in smiles_list:
            if not validate_smiles(smiles):
                results.append({
                    'smiles': smiles,
                    'valid': False,
                    'error': 'Invalid SMILES string'
                })
                continue
            
            # Featurize
            X, _ = self.featurizer([smiles])
            
            # Predict
            prob = self.models['bbbp'].predict_proba(X)[0, 1]
            prediction = int(prob >= 0.5)
            
            # Calculate advanced confidence score
            confidence_score = self._calculate_advanced_confidence(self.models['bbbp'], X, prob)
            
            results.append({
                'smiles': smiles,
                'valid': True,
                'bbb_permeable': bool(prediction),
                'probability': float(prob),
                'confidence': float(confidence_score)
            })
        
        return results
    
    def predict_multiple_properties(self, smiles_list: List[str], properties: List[str]) -> List[Dict]:
        """Predict multiple ADMET properties for given SMILES"""
        results = []
        
        for smiles in smiles_list:
            result = {'smiles': smiles}
            
            if not validate_smiles(smiles):
                result['valid'] = False
                result['error'] = 'Invalid SMILES string'
                results.append(result)
                continue
            
            result['valid'] = True
            
            # Predict each requested property
            if 'bbbp' in properties:
                bbbp_result = self.predict_bbbp([smiles])[0]
                result['bbbp'] = {
                    'permeable': bbbp_result['bbb_permeable'],
                    'probability': bbbp_result['probability'],
                    'confidence': bbbp_result['confidence']
                }
            
            # Add more properties as models become available
            # if 'solubility' in properties:
            #     result['solubility'] = self.predict_solubility([smiles])[0]
            
            results.append(result)
        
        return results
    
    def _calculate_advanced_confidence(self, model, X, prob):
        """
        Calculate advanced confidence score using multiple factors
        
        Args:
            model: Trained model
            X: Feature matrix
            prob: Predicted probability
            
        Returns:
            Confidence score (0-1 scale, higher = more confident)
        """
        # 1. Entropy-based confidence (information theory)
        epsilon = 1e-8  # Prevent log(0)
        entropy = -(prob + epsilon) * np.log2(prob + epsilon) - (1 - prob + epsilon) * np.log2(1 - prob + epsilon)
        entropy_conf = 1 - entropy  # Normalize (max entropy ≈ 1)
        
        # 2. Ensemble variance confidence (for Random Forest)
        ensemble_conf = 1.0
        if hasattr(model, 'estimators_'):
            try:
                # Get predictions from individual trees
                tree_predictions = np.array([tree.predict_proba(X)[0, 1] for tree in model.estimators_])
                variance = np.var(tree_predictions)
                # Convert variance to confidence (lower variance = higher confidence)
                ensemble_conf = 1 / (1 + 10 * variance)
            except Exception:
                ensemble_conf = 1.0
        
        # 3. Distance from decision boundary (scaled)
        boundary_conf = abs(prob - 0.5) * 2
        
        # 4. Probability magnitude confidence (extreme values are more confident)
        magnitude_conf = 2 * max(prob, 1 - prob) - 1  # Scale [0.5, 1] to [0, 1]
        
        # Weighted combination of all factors
        final_confidence = (
            0.3 * entropy_conf +      # Information theory weight
            0.3 * ensemble_conf +     # Model uncertainty weight
            0.2 * boundary_conf +     # Decision boundary weight
            0.2 * magnitude_conf      # Probability magnitude weight
        )
        
        # Ensure confidence is in [0, 1] range
        return max(0.0, min(1.0, final_confidence))


# Utility functions for ADMET analysis
def lipinski_rule_of_five(smiles: str) -> Dict:
    """Check Lipinski's Rule of Five compliance"""
    from rdkit.Chem import Descriptors
    from rdkit import Chem
    
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        return {'valid': False, 'error': 'Invalid SMILES'}
    
    mw = Descriptors.MolWt(mol)
    logp = Descriptors.MolLogP(mol)
    hbd = Descriptors.NumHDonors(mol)
    hba = Descriptors.NumHAcceptors(mol)
    
    violations = 0
    rules = {}
    
    rules['molecular_weight'] = {'value': mw, 'pass': mw <= 500}
    if not rules['molecular_weight']['pass']:
        violations += 1
    
    rules['logp'] = {'value': logp, 'pass': logp <= 5}
    if not rules['logp']['pass']:
        violations += 1
    
    rules['h_bond_donors'] = {'value': hbd, 'pass': hbd <= 5}
    if not rules['h_bond_donors']['pass']:
        violations += 1
    
    rules['h_bond_acceptors'] = {'value': hba, 'pass': hba <= 10}
    if not rules['h_bond_acceptors']['pass']:
        violations += 1
    
    return {
        'valid': True,
        'smiles': smiles,
        'violations': violations,
        'drug_like': violations <= 1,  # Allow 1 violation
        'rules': rules
    }
