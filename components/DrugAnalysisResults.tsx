"use client";
import React from "react";

interface DrugAnalysisResultsProps {
  data: any;
  analysisType: string;
  smiles: string;
}

export const DrugAnalysisResults = ({
  data,
  analysisType,
  smiles,
}: DrugAnalysisResultsProps) => {
  if (!data) {
    return null;
  }

  let result: any;
  if (data.results && Array.isArray(data.results) && data.results.length > 0) {
    result = data.results[0];
  } else if (data.results && !Array.isArray(data.results)) {
    result = data.results;
  } else {
    result = data;
  }

  if (!result) {
    return null;
  }

  const formatValue = (
    value: any,
    key: string,
  ): { text: string; color?: string } => {
    if (typeof value === "boolean") {
      return { text: value ? "True" : "False" };
    }
    if (typeof value === "number") {
      // Check if this is a probability field
      if (key.toLowerCase().includes("probability")) {
        const percentage = (value * 100).toFixed(2);
        const percentageNum = parseFloat(percentage);

        let color = "";
        if (percentageNum >= 75) {
          color = "text-green-400";
        } else if (percentageNum >= 45) {
          color = "text-orange-400";
        } else {
          color = "text-red-400";
        }

        return { text: `${percentage}%`, color };
      }
      return { text: value.toFixed(4) };
    }
    if (Array.isArray(value)) {
      return { text: value.join(", ") };
    }
    return { text: String(value) };
  };

  const flattenObject = (
    obj: any,
    prefix: string = "",
  ): Array<[string, any]> => {
    const entries: Array<[string, any]> = [];

    Object.entries(obj).forEach(([key, value]) => {
      const fullKey = prefix ? `${prefix} > ${key}` : key;

      if (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
      ) {
        entries.push(...flattenObject(value, fullKey));
      } else {
        entries.push([fullKey, value]);
      }
    });

    return entries;
  };

  const formatKey = (key: string): string => {
    return key
      .replace(/_/g, " ")
      .replace(/([A-Z])/g, " $1")
      .replace(/^./, (str) => str.toUpperCase())
      .trim();
  };

  const flattenedEntries = flattenObject(result);

  return (
    <div className="">
      <div className="space-y-3">
        {flattenedEntries.map(([key, value], index) => {
          const formattedValue = formatValue(value, key);
          return (
            <div
              key={`${key}-${index}`}
              className="flex justify-between items-start py-2 border-b border-white/10 last:border-b-0"
            >
              <div className="text-sm text-white/80 font-medium min-w-0 flex-1 pr-4">
                {formatKey(key)}
              </div>
              <div
                className={` font-mono text-right min-w-0 flex-1 ${formattedValue.color || "text-white"} ${formattedValue.color ? "font-semibold text-lg" : "text-sm"}`}
              >
                {formattedValue.text}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
