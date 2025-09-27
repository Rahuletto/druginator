'use client'
import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

interface ErrorDisplayProps {
  error: string
  onRetry?: () => void
}

export const ErrorDisplay = ({ error, onRetry }: ErrorDisplayProps) => {
  return (
    <Card className="border-red-500/50 bg-red-500/10">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-red-200">
          <span className="text-red-400">⚠</span>
          Analysis Error
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="text-red-200 bg-red-900/20 rounded-lg p-4 border border-red-500/30">
          <div className="font-medium mb-2">Error Details:</div>
          <div className="text-sm font-mono">{error}</div>
        </div>
        
        <div className="text-sm text-red-200/80">
          <div className="font-medium mb-2">Possible causes:</div>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>Invalid SMILES string format</li>
            <li>Network connection issues</li>
            <li>API server temporarily unavailable</li>
            <li>Molecule too complex for analysis</li>
          </ul>
        </div>

        <div className="text-sm text-red-200/80">
          <div className="font-medium mb-2">Suggestions:</div>
          <ul className="list-disc list-inside space-y-1 text-xs">
            <li>Check your SMILES string for syntax errors</li>
            <li>Try a simpler molecule structure</li>
            <li>Verify your internet connection</li>
            <li>Wait a moment and try again</li>
          </ul>
        </div>

        {onRetry && (
          <div className="flex justify-center pt-2">
            <Button 
              onClick={onRetry}
              variant="outline"
              className="border-red-500/50 text-red-200 hover:bg-red-500/20 cursor-pointer"
            >
              Try Again
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
