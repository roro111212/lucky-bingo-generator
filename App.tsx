
import React, { useState, useCallback, useEffect, useRef } from 'react';
import { BingoSize, BingoCell, BingoBoardConfig } from './types';
import BingoBoard from './components/BingoBoard';
import html2canvas from 'html2canvas';

const App: React.FC = () => {
  const [config, setConfig] = useState<BingoBoardConfig>({
    size: BingoSize.FIVE,
    min: 1,
    max: 25,
  });
  const [cells, setCells] = useState<BingoCell[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isSequentialMode, setIsSequentialMode] = useState(false);
  const [nextValue, setNextValue] = useState(1);
  const [bulkInput, setBulkInput] = useState('');
  const [showBulkInput, setShowBulkInput] = useState(false);
  
  const boardRef = useRef<HTMLDivElement>(null);

  const calculateBingos = useCallback(() => {
    if (cells.length === 0) return 0;
    const size = config.size;
    let bingoCount = 0;

    // 가로 줄 확인
    for (let r = 0; r < size; r++) {
      let isBingo = true;
      for (let c = 0; c < size; c++) {
        const cell = cells[r * size + c];
        if (!cell.isMarked || cell.value === 0) {
          isBingo = false;
          break;
        }
      }
      if (isBingo) bingoCount++;
    }

    // 세로 줄 확인
    for (let c = 0; c < size; c++) {
      let isBingo = true;
      for (let r = 0; r < size; r++) {
        const cell = cells[r * size + c];
        if (!cell.isMarked || cell.value === 0) {
          isBingo = false;
          break;
        }
      }
      if (isBingo) bingoCount++;
    }

    // 대각선 (좌상 -> 우하)
    let diag1Bingo = true;
    for (let i = 0; i < size; i++) {
      const cell = cells[i * size + i];
      if (!cell.isMarked || cell.value === 0) {
        diag1Bingo = false;
        break;
      }
    }
    if (diag1Bingo) bingoCount++;

    // 대각선 (우상 -> 좌하)
    let diag2Bingo = true;
    for (let i = 0; i < size; i++) {
      const cell = cells[i * size + (size - 1 - i)];
      if (!cell.isMarked || cell.value === 0) {
        diag2Bingo = false;
        break;
      }
    }
    if (diag2Bingo) bingoCount++;

    return bingoCount;
  }, [cells, config.size]);

  const clearBoard = useCallback(() => {
    const countNeeded = config.size * config.size;
    const emptyCells: BingoCell[] = Array.from({ length: countNeeded }, () => ({
      value: 0,
      isMarked: false
    }));
    setCells(emptyCells);
    setNextValue(config.min);
    setError(null);
  }, [config.size, config.min]);

  const generateBoard = useCallback(() => {
    const { size, min, max } = config;
    const countNeeded = size * size;
    const rangeSize = max - min + 1;

    if (rangeSize < countNeeded) {
      setError(`잠깐만요! ${size}x${size} 빙고판을 만들려면 ${countNeeded}개의 고유한 숫자가 필요하지만, 현재 설정된 범위에는 ${rangeSize}개의 숫자만 있습니다.`);
      return;
    }

    setError(null);
    const pool = Array.from({ length: rangeSize }, (_, i) => min + i);
    const shuffled = pool.sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, countNeeded);
    
    const newCells: BingoCell[] = selected.map(val => ({
      value: val,
      isMarked: false
    }));

    setCells(newCells);
    setIsEditing(false);
    setIsSequentialMode(false);
  }, [config]);

  const handleCellClick = (index: number) => {
    if (isSequentialMode) {
      if (nextValue > config.max) {
        setError(`최대 숫자(${config.max})에 도달했습니다.`);
        return;
      }
      updateCellValue(index, nextValue);
      setNextValue(prev => prev + 1);
      setError(null);
    } else if (!isEditing) {
      setCells(prev => prev.map((cell, i) => 
        i === index ? { ...cell, isMarked: !cell.isMarked } : cell
      ));
    }
  };

  const updateCellValue = (index: number, newValue: number) => {
    setCells(prev => prev.map((cell, i) => 
      i === index ? { ...cell, value: newValue } : cell
    ));
  };

  const handleBulkApply = () => {
    const numbers = bulkInput.split(/[\s,]+/).map(n => parseInt(n)).filter(n => !isNaN(n));
    const countNeeded = config.size * config.size;

    if (numbers.length < countNeeded) {
      setError(`입력된 숫자가 부족합니다. ${countNeeded}개가 필요합니다 (현재 ${numbers.length}개).`);
      return;
    }

    const newCells: BingoCell[] = numbers.slice(0, countNeeded).map(val => ({
      value: val,
      isMarked: false
    }));

    setCells(newCells);
    setShowBulkInput(false);
    setBulkInput('');
    setError(null);
  };

  const handleSaveAsImage = async () => {
    if (!boardRef.current) return;
    try {
      const canvas = await html2canvas(boardRef.current, {
        backgroundColor: '#ffffff',
        scale: 2,
        useCORS: true,
      });
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      const link = document.createElement('a');
      link.download = `bingo_${config.size}x${config.size}_${new Date().getTime()}.jpg`;
      link.href = dataUrl;
      link.click();
    } catch (err) {
      console.error('이미지 저장 실패:', err);
      alert('이미지 저장에 실패했습니다.');
    }
  };

  useEffect(() => {
    if (isSequentialMode) {
      setNextValue(config.min);
      setIsEditing(false);
    }
  }, [isSequentialMode, config.min]);

  useEffect(() => {
    generateBoard();
  }, [config.size]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <header className="bg-white border-b border-slate-200 py-6 px-4 mb-8 sticky top-0 z-10 shadow-sm no-print">
        <div className="max-w-4xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-600 p-2 rounded-lg text-white">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-800">럭키 빙고 생성기</h1>
          </div>
          <div className="flex gap-2">
             <button 
              onClick={handleSaveAsImage}
              className="px-4 py-2 bg-emerald-600 text-white hover:bg-emerald-700 rounded-lg flex items-center gap-2 transition-colors font-medium shadow-md shadow-emerald-100"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              이미지 저장
            </button>
            <button 
              onClick={generateBoard}
              className="px-6 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-lg shadow-lg shadow-indigo-200 transition-all font-semibold flex items-center gap-2"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              랜덤 생성
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 space-y-8">
        <section className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 no-print space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-700 uppercase tracking-wider">빙고판 크기</label>
              <div className="flex p-1 bg-slate-100 rounded-lg">
                {[BingoSize.FIVE, BingoSize.SIX, BingoSize.SEVEN].map(s => (
                  <button
                    key={s}
                    onClick={() => setConfig(prev => ({ ...prev, size: s }))}
                    className={`flex-1 py-2 text-sm font-bold rounded-md transition-all ${
                      config.size === s 
                        ? 'bg-white text-indigo-600 shadow-sm' 
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-700 uppercase tracking-wider">랜덤/순차 범위</label>
              <div className="flex gap-1">
                <input 
                  type="number"
                  value={config.min}
                  onChange={(e) => setConfig(prev => ({ ...prev, min: parseInt(e.target.value) || 0 }))}
                  className="w-1/2 px-3 py-2 bg-slate-100 border-none rounded-lg focus:ring-2 focus:ring-indigo-500 font-medium text-sm"
                />
                <span className="self-center text-slate-400">~</span>
                <input 
                  type="number"
                  value={config.max}
                  onChange={(e) => setConfig(prev => ({ ...prev, max: parseInt(e.target.value) || 0 }))}
                  className="w-1/2 px-3 py-2 bg-slate-100 border-none rounded-lg focus:ring-2 focus:ring-indigo-500 font-medium text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-700 uppercase tracking-wider">수동 입력 방법</label>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setIsSequentialMode(!isSequentialMode);
                    if (!isSequentialMode) clearBoard();
                  }}
                  className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all text-xs border-2 ${
                    isSequentialMode 
                    ? 'bg-orange-50 border-orange-500 text-orange-600' 
                    : 'bg-white border-slate-200 text-slate-600 hover:border-orange-400'
                  }`}
                >
                  {isSequentialMode ? '순차 입력 중...' : '순차 입력 모드'}
                </button>
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className={`flex-1 py-2 px-3 rounded-lg font-bold transition-all text-xs border-2 ${
                    isEditing 
                    ? 'bg-indigo-50 border-indigo-600 text-indigo-600' 
                    : 'bg-white border-slate-200 text-slate-600 hover:border-indigo-400'
                  }`}
                >
                  {isEditing ? '수정 완료' : '개별 칸 수정'}
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-700 uppercase tracking-wider">기타</label>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowBulkInput(!showBulkInput)}
                  className="flex-1 py-2 px-3 bg-slate-800 text-white rounded-lg font-bold hover:bg-slate-700 transition-all text-xs"
                >
                  대량 입력
                </button>
                <button
                  onClick={clearBoard}
                  className="flex-1 py-2 px-3 bg-white border border-red-200 text-red-500 rounded-lg font-bold hover:bg-red-50 transition-all text-xs"
                >
                  초기화
                </button>
              </div>
            </div>
          </div>

          {isSequentialMode && (
            <div className="p-4 bg-orange-50 border border-orange-200 rounded-xl flex justify-between items-center animate-pulse">
              <div className="flex items-center gap-3 text-orange-800">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-11a1 1 0 10-2 0v2H7a1 1 0 100 2h2v2a1 1 0 102 0v-2h2a1 1 0 100-2h-2V7z" clipRule="evenodd" />
                </svg>
                <span className="font-bold text-sm">순차 입력 모드 활성화됨: 빙고판의 빈 칸을 클릭하세요.</span>
              </div>
              <div className="text-orange-900 font-extrabold text-lg bg-white px-4 py-1 rounded-full border border-orange-300 shadow-sm">
                다음 기입 숫자: {nextValue}
              </div>
            </div>
          )}

          {showBulkInput && (
            <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100">
              <label className="block text-sm font-bold text-indigo-900 mb-2">숫자들을 공백이나 쉼표로 구분하여 입력하세요:</label>
              <textarea 
                className="w-full h-24 p-3 rounded-lg border-2 border-indigo-200 focus:border-indigo-500 focus:outline-none text-sm font-mono"
                placeholder="예: 1, 15, 3, 24, 7..."
                value={bulkInput}
                onChange={(e) => setBulkInput(e.target.value)}
              />
              <div className="flex justify-end gap-2 mt-3">
                <button onClick={() => setShowBulkInput(false)} className="px-4 py-2 text-sm font-medium text-slate-500">취소</button>
                <button onClick={handleBulkApply} className="px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold text-sm shadow-md">빙고판에 적용</button>
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 bg-red-50 text-red-700 rounded-xl flex items-center gap-3 border border-red-100">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              <span className="font-medium text-sm">{error}</span>
            </div>
          )}
        </section>

        <section className="flex flex-col lg:flex-row gap-8 items-start justify-center print-area">
          <div className="flex-1 w-full max-w-xl mx-auto">
            <BingoBoard 
              ref={boardRef}
              cells={cells} 
              size={config.size} 
              isEditing={isEditing}
              onToggleCell={handleCellClick} 
              onUpdateValue={updateCellValue}
            />
            {(isEditing || isSequentialMode) && (
              <p className="mt-4 text-center text-sm text-indigo-600 font-medium no-print bg-white py-2 rounded-full shadow-sm border border-slate-100">
                {isSequentialMode 
                  ? `👉 클릭하는 순서대로 ${config.min}부터 숫자가 채워집니다.` 
                  : '💡 각 칸의 숫자를 직접 클릭하여 수정할 수 있습니다.'}
              </p>
            )}
          </div>

          <div className="w-full lg:w-72 space-y-4 no-print">
            <div className="bg-slate-800 p-6 rounded-2xl text-white">
              <h4 className="font-bold text-xs uppercase tracking-widest text-slate-400 mb-4">빙고판 통계</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-end border-b border-slate-700 pb-2">
                  <span className="text-xs text-slate-400">빙고 개수</span>
                  <span className="font-extrabold text-2xl text-indigo-400">{calculateBingos()}</span>
                </div>
                <div className="flex justify-between items-end border-b border-slate-700 pb-2">
                  <span className="text-xs text-slate-400">체크됨</span>
                  <span className="font-mono text-xl">{cells.filter(c => c.isMarked).length}</span>
                </div>
                <div className="flex justify-between items-end border-b border-slate-700 pb-2">
                  <span className="text-xs text-slate-400">전체 칸</span>
                  <span className="font-mono text-xl">{cells.length}</span>
                </div>
                <div className="flex justify-between items-end">
                  <span className="text-xs text-slate-400">타입</span>
                  <span className="font-bold text-indigo-400">{config.size}x{config.size}</span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 md:hidden no-print z-10 shadow-lg flex gap-2 overflow-x-auto">
        <button 
          onClick={handleSaveAsImage}
          className="flex-shrink-0 px-4 py-4 bg-emerald-600 text-white rounded-xl font-bold active:scale-95 transition-transform text-xs"
        >
          이미지 저장
        </button>
        <button 
          onClick={generateBoard}
          className="flex-shrink-0 px-4 py-4 bg-slate-100 text-slate-700 rounded-xl font-bold active:scale-95 transition-transform border border-slate-200 text-xs"
        >
          랜덤 생성
        </button>
        <button 
          onClick={() => {
            setIsSequentialMode(!isSequentialMode);
            if (!isSequentialMode) clearBoard();
          }}
          className={`flex-1 py-4 rounded-xl font-bold shadow-lg transition-transform active:scale-95 text-xs ${
            isSequentialMode ? 'bg-orange-600 text-white' : 'bg-white border-2 border-orange-600 text-orange-600'
          }`}
        >
          {isSequentialMode ? '입력 중' : '순차 입력'}
        </button>
      </footer>
    </div>
  );
};

export default App;
