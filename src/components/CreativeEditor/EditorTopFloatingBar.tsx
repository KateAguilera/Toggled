import React from "react";
import { Button } from "@/components/ui/button";
import { Trash2, Droplets, Sparkles, Move } from "lucide-react";

interface EditorTopFloatingBarProps {
  onDelete?: () => void;
  onColor?: () => void;
  onAnimate?: () => void;
  onPosition?: () => void;
}

// Canva-like pill bar sized via Creative Editor CSS vars.
export function EditorTopFloatingBar({
  onDelete,
  onColor,
  onAnimate,
  onPosition,
}: EditorTopFloatingBarProps) {
  return (
    <div
      className="fixed z-40 flex items-center gap-[var(--ce-pill-gap)] rounded-[var(--ce-pill-radius)] border border-border/70 bg-card/95 shadow-[var(--shadow-sm)] backdrop-blur px-3 py-1"
      style={{
        height: "var(--ce-pill-h)",
        top: "74px",
        left: "50%",
        transform: "translateX(-50%)",
      }}
    >
      <Button
        variant="ghost"
        size="icon"
        style={{ width: "var(--ce-pill-button)", height: "var(--ce-pill-button)", borderRadius: "999px" }}
        onClick={onDelete}
        aria-label="Delete"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        style={{ width: "var(--ce-pill-button)", height: "var(--ce-pill-button)", borderRadius: "999px" }}
        onClick={onColor}
        aria-label="Color"
      >
        <Droplets className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        style={{ width: "var(--ce-pill-button)", height: "var(--ce-pill-button)", borderRadius: "999px" }}
        onClick={onAnimate}
        aria-label="Animate"
      >
        <Sparkles className="h-4 w-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        style={{ width: "var(--ce-pill-button)", height: "var(--ce-pill-button)", borderRadius: "999px" }}
        onClick={onPosition}
        aria-label="Position"
      >
        <Move className="h-4 w-4" />
      </Button>
    </div>
  );
}

