"""
Molecular Docking Module
Structure-based virtual screening and molecular docking functionality
"""
import os
import subprocess
import tempfile
from typing import Dict, List, Optional, Tuple
import pandas as pd
import numpy as np

from .molecular_features import validate_smiles, optimize_molecular_conformation


class MolecularDocker:
    """Molecular docking using external tools like SMINA/AutoDock Vina"""
    
    def __init__(self, docking_tool: str = "smina"):
        self.docking_tool = docking_tool
        self.temp_dir = tempfile.mkdtemp()
        
        # Default docking parameters
        self.default_params = {
            'exhaustiveness': 8,
            'num_modes': 9,
            'size_x': 30,
            'size_y': 30,
            'size_z': 30
        }
    
    def check_dependencies(self) -> Dict:
        """Check if required docking tools are available"""
        tools_status = {}
        
        # Check for SMINA
        try:
            result = subprocess.run(['smina', '--help'], 
                                  capture_output=True, text=True, timeout=10)
            tools_status['smina'] = result.returncode == 0
        except (subprocess.TimeoutExpired, FileNotFoundError):
            tools_status['smina'] = False
        
        # Check for OpenBabel
        try:
            result = subprocess.run(['obabel', '--help'], 
                                  capture_output=True, text=True, timeout=10)
            tools_status['obabel'] = result.returncode == 0
        except (subprocess.TimeoutExpired, FileNotFoundError):
            tools_status['obabel'] = False
        
        return tools_status
    
    def prepare_ligand(self, smiles: str, output_path: str) -> bool:
        """Prepare ligand from SMILES for docking"""
        try:
            from rdkit import Chem
            from rdkit.Chem import AllChem
            
            mol = Chem.MolFromSmiles(smiles)
            if mol is None:
                return False
            
            # Add hydrogens and generate 3D coordinates
            mol = Chem.AddHs(mol)
            AllChem.EmbedMolecule(mol)
            AllChem.MMFFOptimizeMolecule(mol)
            
            # Write to MOL file
            mol_path = output_path.replace('.mol2', '.mol')
            Chem.MolToMolFile(mol, mol_path)
            
            # Convert to MOL2 using OpenBabel if available
            if self.check_dependencies()['obabel']:
                subprocess.run([
                    'obabel', '-imol', mol_path, 
                    '-omol2', '-O', output_path
                ], capture_output=True)
                os.remove(mol_path)
                return os.path.exists(output_path)
            else:
                # Fallback: rename mol to mol2 (not ideal but works for some tools)
                os.rename(mol_path, output_path)
                return True
                
        except Exception as e:
            print(f"Error preparing ligand: {e}")
            return False
    
    def dock_molecule(self, smiles: str, receptor_path: str, 
                     center: Tuple[float, float, float],
                     **kwargs) -> Dict:
        """
        Dock a molecule to a protein receptor
        
        Args:
            smiles: SMILES string of the ligand
            receptor_path: Path to receptor PDB file
            center: Binding site center coordinates (x, y, z)
            **kwargs: Additional docking parameters
            
        Returns:
            Docking results dictionary
        """
        if not validate_smiles(smiles):
            return {
                'success': False,
                'error': 'Invalid SMILES string',
                'smiles': smiles
            }
        
        # Check dependencies
        deps = self.check_dependencies()
        if not deps.get('smina', False):
            return {
                'success': False,
                'error': 'SMINA not available. Install SMINA for docking functionality.',
                'smiles': smiles
            }
        
        if not os.path.exists(receptor_path):
            return {
                'success': False,
                'error': f'Receptor file not found: {receptor_path}',
                'smiles': smiles
            }
        
        try:
            # Prepare file paths
            ligand_path = os.path.join(self.temp_dir, 'ligand.mol2')
            output_path = os.path.join(self.temp_dir, 'docked.mol2')
            
            # Prepare ligand
            if not self.prepare_ligand(smiles, ligand_path):
                return {
                    'success': False,
                    'error': 'Failed to prepare ligand',
                    'smiles': smiles
                }
            
            # Set up docking parameters
            params = self.default_params.copy()
            params.update(kwargs)
            
            # Run SMINA docking
            cmd = [
                'smina',
                '-r', receptor_path,
                '-l', ligand_path,
                '--center_x', str(center[0]),
                '--center_y', str(center[1]),
                '--center_z', str(center[2]),
                '--size_x', str(params['size_x']),
                '--size_y', str(params['size_y']),
                '--size_z', str(params['size_z']),
                '--exhaustiveness', str(params['exhaustiveness']),
                '--num_modes', str(params['num_modes']),
                '--out', output_path
            ]
            
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=300)
            
            if result.returncode != 0:
                return {
                    'success': False,
                    'error': f'Docking failed: {result.stderr}',
                    'smiles': smiles
                }
            
            # Parse results
            scores = self.parse_docking_results(result.stdout)
            
            return {
                'success': True,
                'smiles': smiles,
                'docking_scores': scores,
                'best_score': min(scores) if scores else None,
                'num_poses': len(scores),
                'output_file': output_path if os.path.exists(output_path) else None
            }
            
        except subprocess.TimeoutExpired:
            return {
                'success': False,
                'error': 'Docking timed out',
                'smiles': smiles
            }
        except Exception as e:
            return {
                'success': False,
                'error': f'Docking error: {str(e)}',
                'smiles': smiles
            }
    
    def parse_docking_results(self, stdout: str) -> List[float]:
        """Parse docking scores from SMINA output"""
        scores = []
        lines = stdout.split('\n')
        
        for line in lines:
            if 'mode |   affinity' in line:
                continue
            if line.strip() and '|' in line and 'kcal/mol' not in line:
                try:
                    parts = line.split('|')
                    if len(parts) >= 2:
                        score = float(parts[1].strip())
                        scores.append(score)
                except (ValueError, IndexError):
                    continue
        
        return scores
    
    def virtual_screening(self, smiles_list: List[str], receptor_path: str,
                         center: Tuple[float, float, float], 
                         max_compounds: int = 100) -> List[Dict]:
        """
        Perform virtual screening on a list of compounds
        
        Args:
            smiles_list: List of SMILES strings
            receptor_path: Path to receptor PDB file
            center: Binding site center coordinates
            max_compounds: Maximum number of compounds to dock
            
        Returns:
            List of docking results sorted by best score
        """
        results = []
        
        # Limit number of compounds for performance
        compounds_to_dock = smiles_list[:max_compounds]
        
        for i, smiles in enumerate(compounds_to_dock):
            print(f"Docking compound {i+1}/{len(compounds_to_dock)}: {smiles}")
            
            result = self.dock_molecule(smiles, receptor_path, center)
            results.append(result)
        
        # Sort by best docking score (lower is better)
        successful_results = [r for r in results if r['success'] and r['best_score'] is not None]
        successful_results.sort(key=lambda x: x['best_score'])
        
        # Add failed results at the end
        failed_results = [r for r in results if not r['success']]
        
        return successful_results + failed_results
    
    def analyze_binding_site(self, receptor_path: str, 
                           reference_ligand_smiles: Optional[str] = None) -> Dict:
        """
        Analyze binding site properties
        
        Args:
            receptor_path: Path to receptor PDB file
            reference_ligand_smiles: Optional reference ligand for binding site detection
            
        Returns:
            Binding site analysis
        """
        if not os.path.exists(receptor_path):
            return {
                'success': False,
                'error': f'Receptor file not found: {receptor_path}'
            }
        
        try:
            # Basic PDB analysis
            with open(receptor_path, 'r') as f:
                pdb_content = f.read()
            
            # Count atoms and residues
            atom_lines = [line for line in pdb_content.split('\n') if line.startswith('ATOM')]
            hetatm_lines = [line for line in pdb_content.split('\n') if line.startswith('HETATM')]
            
            # Extract coordinates for center calculation
            coordinates = []
            for line in atom_lines:
                try:
                    x = float(line[30:38].strip())
                    y = float(line[38:46].strip())
                    z = float(line[46:54].strip())
                    coordinates.append([x, y, z])
                except (ValueError, IndexError):
                    continue
            
            if coordinates:
                coords_array = np.array(coordinates)
                center = coords_array.mean(axis=0)
                bounds = {
                    'min': coords_array.min(axis=0).tolist(),
                    'max': coords_array.max(axis=0).tolist(),
                    'center': center.tolist()
                }
            else:
                bounds = None
            
            return {
                'success': True,
                'receptor_path': receptor_path,
                'num_atoms': len(atom_lines),
                'num_heteroatoms': len(hetatm_lines),
                'bounds': bounds,
                'suggested_center': center.tolist() if coordinates else None,
                'has_ligands': len(hetatm_lines) > 0
            }
            
        except Exception as e:
            return {
                'success': False,
                'error': f'Analysis failed: {str(e)}'
            }
    
    def cleanup(self):
        """Clean up temporary files"""
        import shutil
        if os.path.exists(self.temp_dir):
            shutil.rmtree(self.temp_dir)
