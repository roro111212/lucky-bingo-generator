
export enum BingoSize {
  FIVE = 5,
  SIX = 6,
  SEVEN = 7
}

export interface BingoCell {
  value: number;
  isMarked: boolean;
}

export interface BingoBoardConfig {
  size: BingoSize;
  min: number;
  max: number;
}
