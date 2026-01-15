
import React, { forwardRef } from 'react';
import { BingoCell, BingoSize } from '../types';

interface BingoBoardProps {
  cells: BingoCell[];
  size: BingoSize;
  isEditing: boolean;
  onToggleCell: (index: number) => void;
  onUpdateValue: (index: number, value: number) => void;
}

const BingoBoard = forwardRef<HTMLDivElement, BingoBoardProps>(({ cells, size, isEditing, onToggleCell, onUpdateValue }, ref) => {
  const gridColsClass = {
    [BingoSize.FIVE]: 'grid-cols-5',
    [BingoSize.SIX]: 'grid-cols-6',
    [BingoSize.SEVEN]: 'grid-cols-7',
  }[size];

  return (
    <div 
      ref={ref}
      className={`grid ${gridColsClass} gap-1 md:gap-2 p-4 bg-white rounded-xl shadow-lg border-8 border-slate-200`}
      style={{ minWidth: '320px' }}
    >
      {cells.map((cell, idx) => (
        <div key={idx} className="relative aspect-square">
          {isEditing ? (
            <input
              type="number"
              value={cell.value === 0 ? '' : cell.value}
              onChange={(e) => onUpdateValue(idx, parseInt(e.target.value) || 0)}
              className="w-full h-full text-center text-sm md:text-xl font-bold rounded-md border-2 border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-600 bg-white text-slate-800 transition-all"
            />
          ) : (
            <button
              onClick={() => onToggleCell(idx)}
              className={`
                w-full h-full flex items-center justify-center 
                text-sm md:text-xl font-bold rounded-md transition-all duration-200
                ${cell.isMarked 
                  ? 'bg-indigo-600 text-white scale-95 shadow-inner' 
                  : 'bg-white text-slate-800 hover:bg-indigo-50 hover:shadow-md'
                }
                ${cell.value === 0 ? 'text-slate-300 italic font-normal' : ''}
                border border-slate-300
              `}
            >
              {cell.value === 0 ? '' : cell.value}
            </button>
          )}
        </div>
      ))}
    </div>
  );
});

BingoBoard.displayName = 'BingoBoard';

export default BingoBoard;
