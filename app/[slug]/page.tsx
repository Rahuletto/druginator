"use client";
import { useEffect, useId, useState } from "react";
import { DrugAnalysisResults } from "@/components/DrugAnalysisResults";
import { ErrorDisplay } from "@/components/ErrorDisplay";
import { LoadingDisplay } from "@/components/LoadingDisplay";
import { MolecularStructure } from "@/components/MolecularStructure";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { items } from "@/lib/items";
import { drugAPI } from "@/utils/api";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

const SlugPage = ({ params }: PageProps) => {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState<any>(null);
  const id = useId();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.resolve(params).then((resolved) => {
      if (alive) setSlug(resolved.slug);
    });
    return () => {
      alive = false;
    };
  }, [params]);

  const item = items.find((item) => item.slug === slug);

  if (slug === null) {
    return null;
  }

  if (!item) {
    return (
      <main className="relative flex flex-col items-center justify-center min-h-screen px-32 py-18">
        <div className="text-center">
          <h1 className="text-4xl text-white font-medium mb-4">
            Tool Not Found
          </h1>
          <p className="text-lg text-white/80">
            The requested analysis tool could not be found.
          </p>
        </div>
      </main>
    );
  }

  const handleAnalysis = async () => {
    if (!input.trim()) {
      setError("Please enter a SMILES string");
      return;
    }

    setLoading(true);
    setError(null);
    setOutput(null);

    try {
      let result: any;
      const smiles = [input.trim()];

      switch (item.slug) {
        case "bbbp":
          result = await drugAPI.predictBloodBrainBarrier(smiles);
          break;
        case "cyp3a4":
          result = await drugAPI.predictTargetActivity(smiles, ["CYP3A4"]);
          break;
        case "cox2":
          result = await drugAPI.predictTargetActivity(smiles, ["COX2"]);
          break;
        case "half-life":
          result = await drugAPI.predictTargetActivity(smiles, ["half_life"]);
          break;
        case "ace2":
          result = await drugAPI.predictTargetActivity(smiles, ["ACE2"]);
          break;
        case "toxicity":
          result = await drugAPI.predictToxicity(smiles);
          break;
        default:
          throw new Error("Unknown analysis type");
      }

      setOutput(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const handleRetry = () => {
    setError(null);
    handleAnalysis();
  };

  return (
    <main className="relative flex flex-col items-center justify-center min-h-screen px-32 py-18">
      <div className="absolute inset-0 w-screen h-screen">
        <img
          src={item.gif}
          alt={`${item.title} background`}
          className="w-full h-full object-cover opacity-10"
        />
      </div>

      <a
        href="/"
        className="bg-white text-black flex items-center justify-center rounded-full text-lg absolute top-8 left-8 w-8 h-8"
      >
        {"<"}
      </a>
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
              <label
                htmlFor={id}
                className="block text-sm font-medium text-white mb-2"
              >
                Enter SMILES String
              </label>
              <Textarea
                id={id}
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
              className="w-fit bg-accent rounded-none text-black hover:bg-accent disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Analyzing..." : `Run ${item.title} Analysis`}
            </Button>

            {loading && <LoadingDisplay />}

            {error && <ErrorDisplay error={error} onRetry={handleRetry} />}

            {output && (
              <div className="space-y-6">
                <h3 className="text-xl text-white font-medium">
                  Analysis Results
                </h3>
                <div className="grid gap-4 md:grid-cols-2 items-center justify-center">
                  <div className="md:col-span-1">
                    <DrugAnalysisResults
                      data={output}
                      analysisType={item.slug}
                      smiles={input.trim()}
                    />
                  </div>
                  <div className="md:col-span-1">
                    <MolecularStructure smiles={input.trim()} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
};

export default SlugPage;
