'use client'
import { useState } from 'react'
import { items, type Item } from '@/lib/items'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { drugAPI } from '@/utils/api'

interface PageProps {
  params: {
    slug: string
  }
}

const SlugPage = ({ params }: PageProps) => {
  const [input, setInput] = useState('')
  const [output, setOutput] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Find the item matching the slug
  const item = items.find(item => item.slug === params.slug)

  if (!item) {
    return (
      <main className="relative flex flex-col items-center justify-center min-h-screen px-32 py-18">
        <div className="text-center">
          <h1 className="text-4xl text-white font-medium mb-4">Tool Not Found</h1>
          <p className="text-lg text-white/80">The requested analysis tool could not be found.</p>
        </div>
      </main>
    )
  }

  const handleAnalysis = async () => {
    if (!input.trim()) {
      setError('Please enter a SMILES string')
      return
    }

    setLoading(true)
    setError(null)
    setOutput(null)

    try {
      let result
      const smiles = [input.trim()]

      switch (item.slug) {
        case 'bbbp':
          result = await drugAPI.predictBloodBrainBarrier(smiles)
          break
        case 'cyp3a4':
          result = await drugAPI.predictTargetActivity(smiles, ['CYP3A4'])
          break
        case 'cox2':
          result = await drugAPI.predictTargetActivity(smiles, ['COX2'])
          break
        case 'half-life':
          result = await drugAPI.predictTargetActivity(smiles, ['half_life'])
          break
        case 'ace2':
          result = await drugAPI.predictTargetActivity(smiles, ['ACE2'])
          break
        case 'toxicity':
          result = await drugAPI.predictADMET(smiles, ['toxicity'])
          break
        default:
          throw new Error('Unknown analysis type')
      }

      setOutput(result)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Analysis failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="relative flex flex-col items-center justify-center min-h-screen px-32 py-18">
      {/* Background GIF */}
      <div className="absolute inset-0 w-screen h-screen">
        <img 
          src={item.gif}
          alt={`${item.title} background`}
          className="w-full h-full object-cover opacity-10"
        />
      </div>
      
      {/* Content */}
        <a href="/" className='bg-white text-black flex items-center justify-center rounded-full text-lg absolute top-8 left-8 w-8 h-8'>{"<"}</a>
      <div className="relative z-10 w-full max-w-4xl">
        <div className="text-center mb-12">
          <h1 className="text-6xl text-white underline decoration-accent decoration-6 font-medium tracking-tight mb-6">
            {item.title}
          </h1>
          <p className="text-lg text-white/80 max-w-2xl mx-auto font-light">
            {item.description}
          </p>
        </div>

        <div className="bg-black/20 backdrop-blur-sm rounded-lg p-8 border border-white/10">
          <div className="space-y-6">
            <div>
              <label htmlFor="smiles-input" className="block text-sm font-medium text-white mb-2">
                Enter SMILES String
              </label>
              <Textarea
                id="smiles-input"
                placeholder="Enter a SMILES string (e.g., CCO for ethanol)"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-white/50 focus:border-accent"
                rows={3}
              />
            </div>

            <Button
              onClick={handleAnalysis}
              disabled={loading || !input.trim()}
              className="w-full bg-accent rounded-none w-fit text-black hover:bg-accent disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Analyzing...' : `Run ${item.title} Analysis`}
            </Button>

            {error && (
              <div className="p-4 bg-red-500/20 border border-red-500/50 rounded-lg">
                <p className="text-red-200">{error}</p>
              </div>
            )}

            {output && (
              <div className="space-y-4">
                <h3 className="text-xl text-white font-medium">Results</h3>
                <div className="bg-white/5 border border-white/10 rounded-lg p-6">
                  <pre className="text-white/90 text-sm overflow-auto whitespace-pre-wrap">
                    {JSON.stringify(output, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}

export default SlugPage
