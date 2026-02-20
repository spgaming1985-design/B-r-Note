import React, { useEffect, useRef, useState } from 'react';
import * as fabric from 'fabric';
import { X, Save, Undo, Crop, Pencil, Eraser, Check, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';

interface ImageEditorProps {
  imageUrl: string;
  onSave: (newImageUrl: string) => void;
  onCancel: () => void;
  darkMode: boolean;
}

export const ImageEditor: React.FC<ImageEditorProps> = ({ imageUrl, onSave, onCancel, darkMode }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fabricCanvasRef = useRef<fabric.Canvas | null>(null);
  const [mode, setMode] = useState<'draw' | 'erase' | 'crop' | 'none'>('draw');
  const [color, setColor] = useState('#10b981'); // Emerald 500
  const [brushSize, setBrushSize] = useState(5);
  const [history, setHistory] = useState<string[]>([]);
  const [cropRect, setCropRect] = useState<fabric.Rect | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;

    const canvas = new fabric.Canvas(canvasRef.current, {
      width: window.innerWidth * 0.9,
      height: window.innerHeight * 0.7,
      backgroundColor: darkMode ? '#1a1a1a' : '#f3f4f6',
    });
    fabricCanvasRef.current = canvas;

    fabric.Image.fromURL(imageUrl, { crossOrigin: 'anonymous' }).then((img) => {
      // Scale image to fit canvas
      const scale = Math.min(
        (canvas.width! * 0.9) / img.width!,
        (canvas.height! * 0.9) / img.height!
      );
      img.set({
        scaleX: scale,
        scaleY: scale,
        left: (canvas.width! - img.width! * scale) / 2,
        top: (canvas.height! - img.height! * scale) / 2,
        selectable: false,
        evented: false,
      });
      canvas.add(img);
      canvas.centerObject(img);
      canvas.renderAll();
      saveToHistory();
    });

    return () => {
      canvas.dispose();
    };
  }, []);

  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    if (mode === 'draw') {
      canvas.isDrawingMode = true;
      const brush = new fabric.PencilBrush(canvas);
      brush.color = color;
      brush.width = brushSize;
      canvas.freeDrawingBrush = brush;
    } else if (mode === 'erase') {
      canvas.isDrawingMode = true;
      const brush = new fabric.PencilBrush(canvas);
      brush.color = darkMode ? '#1a1a1a' : '#f3f4f6'; // Match background for simple erase
      // Note: Real erasing (transparency) is harder with destination-out in Fabric v6 without custom brushes
      // For this app, drawing with background color is a reasonable "eraser"
      brush.width = brushSize * 2;
      canvas.freeDrawingBrush = brush;
    } else {
      canvas.isDrawingMode = false;
    }

    if (mode === 'crop') {
      const rect = new fabric.Rect({
        left: 100,
        top: 100,
        width: 200,
        height: 200,
        fill: 'rgba(0,0,0,0.3)',
        stroke: '#fff',
        strokeDashArray: [5, 5],
        cornerColor: '#10b981',
        cornerSize: 12,
        transparentCorners: false,
      });
      canvas.add(rect);
      canvas.setActiveObject(rect);
      setCropRect(rect);
    } else {
      if (cropRect) {
        canvas.remove(cropRect);
        setCropRect(null);
      }
    }

    canvas.renderAll();
  }, [mode, color, brushSize]);

  const saveToHistory = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;
    const json = JSON.stringify(canvas.toJSON());
    setHistory((prev) => [...prev, json]);
  };

  const undo = () => {
    if (history.length <= 1) return;
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const newHistory = [...history];
    newHistory.pop(); // Remove current state
    const prevState = newHistory[newHistory.length - 1];
    
    canvas.loadFromJSON(prevState).then(() => {
      canvas.renderAll();
      setHistory(newHistory);
    });
  };

  const applyCrop = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas || !cropRect) return;

    const { left, top, width, height, scaleX, scaleY } = cropRect;
    const actualWidth = width! * scaleX!;
    const actualHeight = height! * scaleY!;

    // Create a temporary canvas to get the cropped area
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = actualWidth;
    tempCanvas.height = actualHeight;
    const ctx = tempCanvas.getContext('2d');

    if (ctx) {
      // Hide crop rect before capturing
      cropRect.set('visible', false);
      canvas.renderAll();

      ctx.drawImage(
        canvas.getElement(),
        left!, top!, actualWidth, actualHeight,
        0, 0, actualWidth, actualHeight
      );

      const croppedDataUrl = tempCanvas.toDataURL();
      
      // Clear and reload with cropped image
      canvas.clear();
      canvas.backgroundColor = darkMode ? '#1a1a1a' : '#f3f4f6';
      
      fabric.Image.fromURL(croppedDataUrl).then((img) => {
        canvas.add(img);
        canvas.centerObject(img);
        canvas.renderAll();
        setMode('none');
        saveToHistory();
      });
    }
  };

  const handleSave = () => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    // Find the image object to get its bounds, or just export the whole canvas
    // Better to export only the "content" area if possible, but for now export visible canvas
    
    // We want to export without the background color if possible, or just the main image
    // Let's find the main image or group
    const objects = canvas.getObjects();
    if (objects.length === 0) return;

    // To get a clean export, we should ideally crop to the bounding box of all objects
    // But for simplicity, we'll just export the canvas
    const dataUrl = canvas.toDataURL({
      format: 'png',
      quality: 1,
    });
    onSave(dataUrl);
  };

  // Listen for path created to save history
  useEffect(() => {
    const canvas = fabricCanvasRef.current;
    if (!canvas) return;

    const handlePathCreated = () => {
      saveToHistory();
    };

    canvas.on('path:created', handlePathCreated);
    return () => {
      canvas.off('path:created', handlePathCreated);
    };
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[200] bg-black/90 backdrop-blur-md flex flex-col"
    >
      {/* Toolbar */}
      <div className={`p-4 flex flex-wrap items-center justify-between gap-4 border-b ${darkMode ? 'bg-black border-white/10' : 'bg-white border-black/10'}`}>
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
          <button 
            onClick={() => setMode('draw')}
            className={`p-3 rounded-xl transition-all ${mode === 'draw' ? 'bg-emerald-500 text-white' : (darkMode ? 'bg-white/5 text-white' : 'bg-black/5 text-black')}`}
            title="Zeichnen"
          >
            <Pencil size={20} />
          </button>
          <button 
            onClick={() => setMode('erase')}
            className={`p-3 rounded-xl transition-all ${mode === 'erase' ? 'bg-emerald-500 text-white' : (darkMode ? 'bg-white/5 text-white' : 'bg-black/5 text-black')}`}
            title="Radieren"
          >
            <Eraser size={20} />
          </button>
          <button 
            onClick={() => setMode('crop')}
            className={`p-3 rounded-xl transition-all ${mode === 'crop' ? 'bg-emerald-500 text-white' : (darkMode ? 'bg-white/5 text-white' : 'bg-black/5 text-black')}`}
            title="Zuschneiden"
          >
            <Crop size={20} />
          </button>
          
          <div className="h-8 w-px bg-black/10 mx-2" />

          {mode === 'draw' && (
            <div className="flex items-center gap-2">
              {['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#000000', '#ffffff'].map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full border-2 transition-transform active:scale-90 ${color === c ? 'border-emerald-500 scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }}
                />
              ))}
              <input 
                type="color" 
                value={color} 
                onChange={(e) => setColor(e.target.value)}
                className="w-8 h-8 rounded-full overflow-hidden border-none p-0 cursor-pointer"
              />
            </div>
          )}

          {mode === 'crop' && (
            <button 
              onClick={applyCrop}
              className="flex items-center gap-2 bg-emerald-500 text-white px-4 py-2 rounded-xl font-medium hover:bg-emerald-600 transition-all"
            >
              <Check size={18} />
              <span>Anwenden</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={undo}
            disabled={history.length <= 1}
            className={`p-3 rounded-xl transition-all disabled:opacity-30 ${darkMode ? 'bg-white/5 text-white' : 'bg-black/5 text-black'}`}
            title="Rückgängig"
          >
            <Undo size={20} />
          </button>
          <div className="h-8 w-px bg-black/10 mx-2" />
          <button 
            onClick={onCancel}
            className={`p-3 rounded-xl transition-all ${darkMode ? 'bg-white/5 text-white' : 'bg-black/5 text-black'}`}
          >
            <X size={20} />
          </button>
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 bg-emerald-500 text-white px-6 py-3 rounded-xl font-bold hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20"
          >
            <Save size={20} />
            <span>Speichern</span>
          </button>
        </div>
      </div>

      {/* Canvas Area */}
      <div className="flex-1 flex items-center justify-center p-4 overflow-hidden">
        <div className="relative shadow-2xl rounded-lg overflow-hidden border border-white/10">
          <canvas ref={canvasRef} />
        </div>
      </div>

      {/* Brush Size Slider */}
      {(mode === 'draw' || mode === 'erase') && (
        <div className={`p-4 border-t flex items-center gap-4 justify-center ${darkMode ? 'bg-black border-white/10' : 'bg-white border-black/10'}`}>
          <span className="text-xs font-bold uppercase tracking-widest opacity-40">Pinselgröße</span>
          <input 
            type="range" 
            min="1" 
            max="50" 
            value={brushSize} 
            onChange={(e) => setBrushSize(parseInt(e.target.value))}
            className="w-full max-w-xs accent-emerald-500"
          />
          <span className="text-xs font-mono w-8">{brushSize}</span>
        </div>
      )}
    </motion.div>
  );
};
