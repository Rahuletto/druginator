"use client";
import React from "react";

interface LoadingDisplayProps {
  message?: string;
}

export const LoadingDisplay = ({
  message = "Analyzing...",
}: LoadingDisplayProps) => {
  return (
    <div className="flex items-center justify-center py-8">
      <div className="flex items-center gap-3">
        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-accent"></div>
        <span className="text-white/80 text-sm">{message}</span>
      </div>
    </div>
  );
};
