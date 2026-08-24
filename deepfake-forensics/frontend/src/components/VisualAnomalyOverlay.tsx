import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface VisualAnomalyOverlayProps {
  originalUrl: string;
  heatmapUrl: string;
}

export const VisualAnomalyOverlay: React.FC<VisualAnomalyOverlayProps> = ({ originalUrl, heatmapUrl }) => {
  const [opacity, setOpacity] = useState<number>(0.5);
  const [showOverlay, setShowOverlay] = useState<boolean>(true);

  // Helper to prepend /uploads/ if it's a relative filename
  const getFullUrl = (url: string) => {
    if (url.startsWith('http') || url.startsWith('/')) {
      return url;
    }
    return `/uploads/${url}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center bg-[#070b16] p-3 rounded-lg border border-slate-800">
        <div className="text-xs font-mono text-slate-400">
          IMAGE ERROR LEVEL ANALYSIS (ELA) COMPARATOR
        </div>
        
        <div className="flex items-center gap-4">
          {/* Toggle Display */}
          <button 
            onClick={() => setShowOverlay(!showOverlay)}
            className="flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 font-mono"
          >
            {showOverlay ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                HIDE HEATMAP
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                SHOW HEATMAP
              </>
            )}
          </button>
          
          {/* Opacity Slider */}
          {showOverlay && (
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-500 font-mono">OPACITY:</span>
              <input 
                type="range" 
                min="0" 
                max="1" 
                step="0.05" 
                value={opacity}
                onChange={(e) => setOpacity(parseFloat(e.target.value))}
                className="w-24 accent-cyber-accent cursor-pointer bg-slate-800"
              />
              <span className="text-[10px] text-cyan-400 font-mono w-8 text-right">
                {Math.round(opacity * 100)}%
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Interactive Compare Canvas */}
      <div className="relative w-full max-h-[480px] overflow-hidden bg-slate-950 rounded-lg border border-slate-800 flex items-center justify-center p-2">
        {/* Base: Original Image */}
        <img 
          src={getFullUrl(originalUrl)} 
          alt="Original Forensic Evidence" 
          className="max-w-full max-h-[440px] object-contain rounded"
        />

        {/* Overlay: ELA Heatmap */}
        {showOverlay && (
          <img 
            src={getFullUrl(heatmapUrl)} 
            alt="ELA Manipulation Heatmap" 
            style={{ opacity }}
            className="absolute max-w-full max-h-[440px] object-contain rounded transition-opacity duration-75 pointer-events-none"
          />
        )}
      </div>

      <div className="p-3 bg-cyan-950/20 border border-cyan-800/30 rounded-lg">
        <p className="text-[11px] leading-relaxed text-cyan-200">
          <b>How to analyze ELA:</b> Error Level Analysis resaves the image at a baseline quality (90%) and subtracts it from the original. 
          Authentic surfaces will have uniform, dark error patterns. Spliced elements, text, or edited boundaries 
          will stand out with higher local brightness/contrast.
        </p>
      </div>
    </div>
  );
};
