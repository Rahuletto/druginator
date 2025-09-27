'use client'
import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

interface MolecularStructureProps {
  smiles: string
}

export const MolecularStructure = ({ smiles }: MolecularStructureProps) => {
  // Generate a CDK Depict URL for the molecular structure
  const getStructureImageUrl = (smilesString: string) => {
    const encodedSmiles = encodeURIComponent(smilesString)
    return `https://www.simolecule.com/cdkdepict/depict/bow/svg?smi=${encodedSmiles}&w=50&h=50&abbr=on&hdisp=bridgehead&showtitle=true`
  }

  return (
    <div className="w-full">
      
      <img
              src={getStructureImageUrl(smiles)}
              alt="Molecular structure"
              className="rounded-lg object-contain mx-auto"
              onError={(e) => {
                const target = e.target as HTMLImageElement
                target.style.display = 'none'
                target.nextElementSibling?.classList.remove('hidden')
              }}
            />
    </div>
  )
}
