export interface JndDevelopmentSourceQuality {
  readonly status: "QUARANTINED_FOR_REVIEW";
  readonly productEligible: false;
  readonly developmentDisplayEligible: true;
  readonly issueCount: number;
}

export interface JndDevelopmentSourceQualityReader {
  read(): Promise<JndDevelopmentSourceQuality>;
}
