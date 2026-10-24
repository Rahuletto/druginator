"""
Molecular featurization utilities for drug discovery
"""
import numpy as np
import pandas as pd
from rdkit import Chem
from rdkit.Chem import AllChem, DataStructs
from typing import Tuple, Optional


class MolecularFeaturizer:
    """Base class for molecular featurization"""
    
    def __init__(self, smiles_col: str = 'smiles'):
        self.smiles_col = smiles_col
    
    def __call__(self, data):
        raise NotImplementedError()


class ECFPFeaturizer(MolecularFeaturizer):
    """Extended Connectivity Fingerprints (Morgan Fingerprints) Featurizer"""
    
    def __init__(self, radius: int = 2, length: int = 1024, smiles_col: str = 'Smiles'):
        super().__init__(smiles_col)
        self.radius = radius
        self.length = length
    
    def __call__(self, data) -> Tuple[np.ndarray, Optional[np.ndarray]]:
        """
        Generate ECFP fingerprints for molecules
        
        Args:
            data: DataFrame with SMILES strings or list of SMILES
            
        Returns:
            Tuple of (fingerprints, labels) where labels is None if no y_column
        """
        if isinstance(data, list):
            smiles_list = data
            labels = None
        elif isinstance(data, pd.DataFrame):
            smiles_list = data[self.smiles_col].tolist()
            labels = None
        else:
            raise ValueError("Data must be a list of SMILES or DataFrame")
        
        fingerprints = []
        
        for smiles in smiles_list:
            mol = Chem.MolFromSmiles(smiles)
            if mol is not None:
                fp = AllChem.GetMorganFingerprintAsBitVect(mol, self.radius, nBits=self.length)
                arr = np.zeros((self.length,))
                DataStructs.ConvertToNumpyArray(fp, arr)
                fingerprints.append(arr)
            else:
                # Handle invalid SMILES
                fingerprints.append(np.zeros(self.length))
        
        return np.array(fingerprints), labels


def validate_smiles(smiles: str) -> bool:
    """Validate SMILES string"""
    try:
        mol = Chem.MolFromSmiles(smiles)
        return mol is not None
    except Exception:
        return False


def calculate_molecular_descriptors(smiles: str) -> dict:
    """Calculate basic molecular descriptors"""
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        return {}
    
    from rdkit.Chem import Descriptors, rdMolDescriptors
    
    descriptors = {
        'molecular_weight': Descriptors.MolWt(mol),
        'logp': Descriptors.MolLogP(mol),
        'num_h_donors': Descriptors.NumHDonors(mol),
        'num_h_acceptors': Descriptors.NumHAcceptors(mol),
        'tpsa': Descriptors.TPSA(mol),
        'num_rotatable_bonds': Descriptors.NumRotatableBonds(mol),
        'num_aromatic_rings': rdMolDescriptors.CalcNumAromaticRings(mol),
        'num_rings': rdMolDescriptors.CalcNumRings(mol)
    }
    
    return descriptors


def optimize_molecular_conformation(smiles: str) -> Optional[str]:
    """Optimize 3D conformation of molecule"""
    mol = Chem.MolFromSmiles(smiles)
    if mol is None:
        return None
    
    mol = Chem.AddHs(mol)
    AllChem.EmbedMolecule(mol)
    AllChem.MMFFOptimizeMolecule(mol)
    
    return Chem.MolToMolBlock(mol, kekulize=False)
