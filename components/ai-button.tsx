"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sparkles, Loader2 } from "lucide-react";

interface AIButtonProps {
  type: "summary" | "improve" | "tags";
  content: string;
  title?: string;
  onResult: (result: string | string[]) => void;
  disabled?: boolean;
}

const buttonLabels = {
  summary: "Generate Summary",
  improve: "Improve Note",
  tags: "Generate Tags",
};

export function AIButton({ type, content, title, onResult, disabled }: AIButtonProps) {
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    if (!content.trim()) return;

    setLoading(true);
    try {
      const response = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, content, title }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Prioritize message field, then error field
        const errorMessage = data.message || data.error || "AI request failed";
        const details = data.details ? `\n\nDetails: ${data.details}` : "";
        console.error("AI API error - Full response:", data);
        console.error("AI API error - Status:", response.status);
        alert(`Error: ${errorMessage}${details}`);
        return;
      }

      onResult(data.result);
    } catch (error) {
      console.error("AI request error:", error);
      const errorMessage = error instanceof Error ? error.message : "Failed to process AI request. Please check your OpenAI API key and try again.";
      alert(`Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      onClick={handleClick}
      disabled={loading || disabled || !content.trim()}
      className="gap-2"
    >
      {loading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Processing...
        </>
      ) : (
        <>
          <Sparkles className="h-4 w-4" />
          {buttonLabels[type]}
        </>
      )}
    </Button>
  );
}

