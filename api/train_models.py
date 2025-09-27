#!/usr/bin/env python3

import os
import sys
from pathlib import Path

from models import ADMETPredictor, TargetIdentificationPredictor, BindingScorePredictor

def train_admet_models():
    print("🧪 Training ADMET Models")
    print("=" * 40)
    
    admet_predictor = ADMETPredictor()
    
    print("\n1. Training BBBP (Blood-Brain Barrier Permeability) Model...")
    try:
        result = admet_predictor.train_bbbp_model()
        print(f"✅ BBBP Model Training Complete!")
        print(f"   - Train AUC: {result['train_auc']:.4f}")
        print(f"   - Test AUC: {result['test_auc']:.4f}")
        print(f"   - Model Saved: {result['model_saved']}")
    except Exception as e:
        print(f"❌ BBBP Model Training Failed: {e}")
        print("   Make sure PyTDC is installed: pip install PyTDC")

def train_target_models():
    print("\n🎯 Training Target Identification Models")
    print("=" * 50)
    
    target_predictor = TargetIdentificationPredictor()
    
    datasets_dir = Path("datasets")
    if not datasets_dir.exists():
        print("⚠️  Creating datasets directory...")
        datasets_dir.mkdir(exist_ok=True)
        print("   Please add your dataset files to the 'datasets/' directory:")
        print("   - ace2.csv (for ACE-2 target)")
        print("   - cox2.csv (for COX-2 target)")
        print("   - hepg2.csv (for HepG2 target)")
        return
    
    available_datasets = {
        'ace2': datasets_dir / 'ACE-2.csv',
        'cox2': datasets_dir / 'COX-2.csv',
        'cyp3a4': datasets_dir / 'cyp3a4_veith.csv',
        'half_life': datasets_dir / 'half_life_obach.csv',
        'hepg2': datasets_dir / 'hepg2.csv'
    }
    
    for target_name, dataset_path in available_datasets.items():
        if dataset_path.exists():
            print(f"\n2. Training {target_name.upper()} Target Model...")
            try:
                result = target_predictor.train_target_model(target_name, str(dataset_path))
                print(f"✅ {target_name.upper()} Model Training Complete!")
                print(f"   - Best Params: {result['best_params']}")
                print(f"   - Train AUC: {result['train_auc']:.4f}")
                print(f"   - Test AUC: {result['test_auc']:.4f}")
                print(f"   - Train Accuracy: {result['train_accuracy']:.4f}")
                print(f"   - Test Accuracy: {result['test_accuracy']:.4f}")
                print(f"   - Model Saved: {result['model_saved']}")
            except Exception as e:
                print(f"❌ {target_name.upper()} Model Training Failed: {e}")
        else:
            print(f"⏭️  Skipping {target_name.upper()} - Dataset not found: {dataset_path}")

def train_binding_models():
    print("\n🔗 Training Binding Prediction Models")
    print("=" * 45)
    
    binding_predictor = BindingScorePredictor()
    
    print("\n3. Training Drug-Target Binding Model...")
    print("   This requires DeepPurpose and training data...")
    
    sample_drugs = ["CC(=O)OC1=CC=CC=C1C(=O)O"]  # Aspirin
    sample_targets = ["MKKFFDSRREQGGSGLGSGSSGGGGSTSGLGSGYIGRVFGIGRQQVTVDEVLAEGGFAIVFLVRTSNGMK"]
    sample_scores = [7.5]
    
    try:
        result = binding_predictor.train_model(sample_drugs, sample_targets, sample_scores)
        if result['status'] == 'success':
            print("✅ Binding Model Training Complete!")
            print(f"   - Status: {result['message']}")
            print(f"   - Model Saved: {result['model_saved']}")
        else:
            print(f"❌ Binding Model Training Failed: {result['message']}")
    except Exception as e:
        print(f"❌ Binding Model Training Failed: {e}")
        print("   DeepPurpose might not be installed.")
        print("   Install with: pip install git+https://github.com/kexinhuang12345/DeepPurpose.git")

def create_sample_datasets():
    print("\n📁 Creating Sample Datasets")
    print("=" * 35)
    
    datasets_dir = Path("datasets")
    datasets_dir.mkdir(exist_ok=True)
    
    sample_ace2_data = """Molecule ChEMBL ID;Molecule Name;Molecular Weight;#RO5 Violations;Smiles;Standard Value;Standard Units;pChEMBL Value;Standard Type;Standard Relation
CHEMBL123;Sample Drug 1;300.5;0;CC(=O)OC1=CC=CC=C1C(=O)O;1000;nM;6.0;IC50;=
CHEMBL124;Sample Drug 2;250.3;0;CCO;5000;nM;5.3;IC50;=
CHEMBL125;Sample Drug 3;450.7;1;CN1C=NC2=C1C(=O)N(C(=O)N2C)C;500;nM;6.3;IC50;="""
    
    ace2_file = datasets_dir / "ace2.csv"
    if not ace2_file.exists():
        with open(ace2_file, 'w') as f:
            f.write(sample_ace2_data)
        print(f"✅ Created sample ACE-2 dataset: {ace2_file}")
    else:
        print(f"⏭️  ACE-2 dataset already exists: {ace2_file}")
    
    print("\n💡 To use real datasets:")
    print("   1. Download datasets from ChEMBL, TDC, or other sources")
    print("   2. Format as CSV with required columns")
    print("   3. Place in the 'datasets/' directory")
    print("   4. Run training again")

def main():
    print("🧬 Druginator Model Training")
    print("=" * 50)
    print("This script will train all available ML models.")
    print("Make sure you have installed all dependencies:")
    print("- pip install -r requirements.txt")
    print("- pip install PyTDC (for ADMET models)")
    print("- pip install git+https://github.com/kexinhuang12345/DeepPurpose.git (for binding models)")
    print("\n" + "=" * 50)
    
    choice = input("\nWhat would you like to do?\n1. Train all models\n2. Train ADMET models only\n3. Train Target models only\n4. Train Binding models only\n5. Create sample datasets\n6. Exit\n\nChoice (1-6): ")
    
    if choice == '1':
        create_sample_datasets()
        train_admet_models()
        train_target_models()
        train_binding_models()
    elif choice == '2':
        train_admet_models()
    elif choice == '3':
        create_sample_datasets()
        train_target_models()
    elif choice == '4':
        train_binding_models()
    elif choice == '5':
        create_sample_datasets()
    elif choice == '6':
        print("👋 Goodbye!")
        return
    else:
        print("❌ Invalid choice. Please run again.")
        return
    
    print("\n" + "=" * 50)
    print("🎉 Training Complete!")
    print("\nYour trained models are saved in:")
    print("- models/admet/ (ADMET models)")
    print("- models/targets/ (Target identification models)")  
    print("- models/binding/ (Binding prediction models)")
    print("\nYou can now start the API server:")
    print("cd api && python index.py")

if __name__ == "__main__":
    main()
