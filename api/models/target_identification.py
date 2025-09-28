"""
Target Identification Module
Predicts potential drug targets using machine learning models
"""
import numpy as np
import pandas as pd
import pickle
import os
from typing import Dict, List, Optional
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import roc_auc_score, accuracy_score
from sklearn.model_selection import train_test_split

from .molecular_features import ECFPFeaturizer, validate_smiles


class TargetIdentificationPredictor:
    """Target Identification using machine learning models"""
    
    def __init__(self, model_dir: str = "models/targets"):
        self.model_dir = model_dir
        self.models = {}
        self.featurizer = ECFPFeaturizer(radius=2, length=1024, smiles_col='Smiles')
        
        # Ensure models directory exists
        os.makedirs(model_dir, exist_ok=True)
        
        # Available targets
        self.available_targets = ['ace2', 'cox2', 'hepg2']
    
    def load_model(self, target_name: str) -> bool:
        """Load a trained model for a specific target"""
        model_path = os.path.join(self.model_dir, f"{target_name}_model.pkl")
        
        if os.path.exists(model_path):
            with open(model_path, 'rb') as f:
                self.models[target_name] = pickle.load(f)
            return True
        return False
    
    def save_model(self, target_name: str, model):
        """Save a trained model"""
        model_path = os.path.join(self.model_dir, f"{target_name}_model.pkl")
        with open(model_path, 'wb') as f:
            pickle.dump(model, f)
    
    def train_target_model(self, target_name: str, data_path: Optional[str] = None) -> Dict:
        """
        Train a target identification model
        
        Args:
            target_name: Name of the target (e.g., 'ace2', 'cox2')
            data_path: Path to training data CSV file
            
        Returns:
            Training metrics
        """
        if data_path is None:
            # Use default dataset paths (would need to be provided)
            data_path = f"datasets/{target_name}.csv"
        
        if not os.path.exists(data_path):
            raise FileNotFoundError(f"Training data not found at {data_path}")
        
        # Load data with appropriate separator
        if target_name in ['ace2', 'cox2']:
            df = pd.read_csv(data_path, sep=';')
        else:
            df = pd.read_csv(data_path, sep=',')
        
        # Preprocess data based on target type
        if target_name in ['ace2', 'cox2']:
            # Filter for IC50/Ki data and create binary classification
            activity_types = ['IC50', 'Ki']
            
            # Clean column names (remove quotes)
            df.columns = df.columns.str.strip('"')
            
            # Filter for relevant activity types and valid relations
            df = df[df['Standard Type'].isin(activity_types)]
            df = df[df['Standard Relation'].str.contains('=', na=False)]
            df = df.dropna(subset=['Smiles', 'Standard Value'])
            
            # Convert Standard Value to numeric, handling any non-numeric values
            df['Standard Value'] = pd.to_numeric(df['Standard Value'], errors='coerce')
            df = df.dropna(subset=['Standard Value'])
            
            # Create binary classification based on median (lower values = more active = 1)
            median_value = df['Standard Value'].median()
            df['class'] = (df['Standard Value'] <= median_value).astype(int)
            
        elif target_name == 'cyp3a4':
            # CYP3A4 dataset format: Drug_ID, Drug, Y
            df = df.rename(columns={'Drug': 'Smiles', 'Y': 'class'})
            df = df.dropna(subset=['Smiles', 'class'])
            
        elif target_name == 'half_life':
            # Half-life dataset format: ID, X, Y (regression -> classification)
            df = df.rename(columns={'X': 'Smiles', 'Y': 'half_life'})
            df = df.dropna(subset=['Smiles', 'half_life'])
            
            # Convert to binary classification based on median half-life
            median_hl = df['half_life'].median()
            df['class'] = (df['half_life'] >= median_hl).astype(int)  # 1 = long half-life
        else:
            # Assume data is already preprocessed with 'Smiles' and 'class' columns
            if 'class' not in df.columns:
                raise ValueError(f"Training data for {target_name} must have 'class' column")
        
        # Split data
        train_df, test_df = train_test_split(df, test_size=0.2, random_state=42)
        
        # Featurize
        X_train, _ = self.featurizer(train_df)
        y_train = train_df['class'].values
        X_test, _ = self.featurizer(test_df)
        y_test = test_df['class'].values
        
        # Train model with hyperparameter optimization
        from sklearn.model_selection import GridSearchCV
        
        param_grid = {
            'n_estimators': [100, 200],
            'max_depth': [None, 10, 20],
            'min_samples_split': [2, 5],
            'min_samples_leaf': [1, 2]
        }
        
        rf = RandomForestClassifier(random_state=42)
        grid_search = GridSearchCV(
            estimator=rf, 
            param_grid=param_grid, 
            cv=3, 
            scoring='accuracy', 
            n_jobs=-1
        )
        
        grid_search.fit(X_train, y_train)
        best_model = grid_search.best_estimator_
        
        # Evaluate
        train_pred = best_model.predict_proba(X_train)[:, 1]
        test_pred = best_model.predict_proba(X_test)[:, 1]
        
        train_auc = roc_auc_score(y_train, train_pred)
        test_auc = roc_auc_score(y_test, test_pred)
        
        train_acc = accuracy_score(y_train, best_model.predict(X_train))
        test_acc = accuracy_score(y_test, best_model.predict(X_test))
        
        # Save model
        self.models[target_name] = best_model
        self.save_model(target_name, best_model)
        
        return {
            'target': target_name,
            'best_params': grid_search.best_params_,
            'train_auc': train_auc,
            'test_auc': test_auc,
            'train_accuracy': train_acc,
            'test_accuracy': test_acc,
            'model_saved': True
        }
    
    def predict_target_activity(self, target_name: str, smiles_list: List[str], threshold: float = 0.5) -> List[Dict]:
        """Predict activity against a specific target"""
        if target_name not in self.models:
            if not self.load_model(target_name):
                raise ValueError(f"{target_name} model not found. Train the model first.")
        
        results = []
        for smiles in smiles_list:
            if not validate_smiles(smiles):
                results.append({
                    'smiles': smiles,
                    'target': target_name,
                    'valid': False,
                    'error': 'Invalid SMILES string'
                })
                continue
            
            # Featurize
            X, _ = self.featurizer([smiles])
            
            # Predict
            prob = self.models[target_name].predict_proba(X)[0, 1]
            prediction = int(prob >= threshold)
            
            # Calculate advanced confidence score
            confidence_score = self._calculate_advanced_confidence(self.models[target_name], X, prob)
            
            results.append({
                'smiles': smiles,
                'target': target_name,
                'valid': True,
                'active': bool(prediction),
                'probability': float(prob),
                'confidence': float(confidence_score)
            })
        
        return results
    
    def predict_multiple_targets(self, smiles_list: List[str], targets: Optional[List[str]] = None) -> List[Dict]:
        """Predict activity against multiple targets"""
        if targets is None:
            targets = [t for t in self.available_targets if t in self.models or self.load_model(t)]
        
        results = []
        for smiles in smiles_list:
            result = {'smiles': smiles}
            
            if not validate_smiles(smiles):
                result['valid'] = False
                result['error'] = 'Invalid SMILES string'
                results.append(result)
                continue
            
            result['valid'] = True
            result['targets'] = {}
            
            for target in targets:
                try:
                    target_result = self.predict_target_activity(target, [smiles])[0]
                    result['targets'][target] = {
                        'active': target_result['active'],
                        'probability': target_result['probability'],
                        'confidence': target_result['confidence']
                    }
                except Exception as e:
                    result['targets'][target] = {
                        'error': str(e)
                    }
            
            results.append(result)
        
        return results
    
    def get_target_profile(self, smiles: str) -> Dict:
        """Get comprehensive target profile for a molecule"""
        if not validate_smiles(smiles):
            return {'valid': False, 'error': 'Invalid SMILES string'}
        
        # Load available models
        available_targets = []
        for target in self.available_targets:
            if target in self.models or self.load_model(target):
                available_targets.append(target)
        
        if not available_targets:
            return {'valid': True, 'error': 'No trained models available'}
        
        results = self.predict_multiple_targets([smiles], available_targets)[0]
        
        # Add summary statistics
        if 'targets' in results:
            active_targets = [t for t, data in results['targets'].items() 
                            if 'active' in data and data['active']]
            
            avg_probability = np.mean([data['probability'] for data in results['targets'].values() 
                                     if 'probability' in data])
            
            results['summary'] = {
                'total_targets_tested': len(available_targets),
                'active_targets': active_targets,
                'num_active_targets': len(active_targets),
                'average_probability': float(avg_probability),
                'promiscuity_score': len(active_targets) / len(available_targets) if available_targets else 0
            }
        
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