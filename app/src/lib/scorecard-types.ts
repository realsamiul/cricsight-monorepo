export type Batter = {
  id: string;
  name: string;
  avatar?: string;
  captain?: boolean;
  keeper?: boolean;
  hand?: "RHB" | "LHB";
  dismissal?: string;
  notOut?: boolean;
  onStrike?: boolean;
  score: number;
  ball: number;
  four_x: number;
  six_x: number;
  dots?: number;
  fow_score?: number | null;
  fow_balls?: number | null; // W5: pre-rounded to 1dp
};

export type Bowler = {
  id: string;
  name: string;
  avatar?: string;
  overs: number;
  medians: number;
  runs: number;
  wickets: number;
  rate: number;
  dots?: number;
  four_x?: number;
  six_x?: number;
  wides?: number;
  noballs?: number;
};

export type FallOfWicket = {
  wicket: number;
  score: number;
  batter: string;
  over: string;
};

export type Extras = {
  total: number;
  bye?: number;
  leg_bye?: number;
  noball?: number;
  wide?: number;
};

export type Innings = {
  id: string;
  team: string;
  label: string;
  score: number;
  wickets: number;
  overs: string;
  runRate: number;
  boundaries4: number;
  boundaries6: number;
  batters: Batter[];
  bowlers: Bowler[];
  extras: Extras;
  didNotBat: string[];
  fow: FallOfWicket[];
};
