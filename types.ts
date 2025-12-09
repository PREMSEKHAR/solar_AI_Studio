export interface AddressData {
  address: string;
  lat: number;
  lng: number;
}

export interface SolarPanel {
  center: { lat: number; lng: number };
  orientation: 'PORTRAIT' | 'LANDSCAPE';
  tilt: number;
  azimuth: number;
}

export interface SolarFinancials {
  systemSizeKw: number;
  monthlyBill: number;
  estimatedSavings20Years: number;
  paybackPeriodYears: number;
  panelsCount: number;
  co2OffsetTons: number;
  panels?: SolarPanel[];
}

export interface SolarReportData {
  address: AddressData;
  financials: SolarFinancials;
  geminiAnalysis: string;
  monthlyProduction: number[];
}

export enum AppState {
  HOME = 'HOME',
  ANALYZING = 'ANALYZING',
  REPORT = 'REPORT',
}