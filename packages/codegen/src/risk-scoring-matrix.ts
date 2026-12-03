export type TRiskScoreWeight = {
  value: string
  weight: number
}

export type TRiskScoreBand = {
  impact: string
  maxScore: number
}

export type TRiskScoringMatrix = {
  impacts: TRiskScoreWeight[]
  likelihoods: TRiskScoreWeight[]
  bands: TRiskScoreBand[]
}
