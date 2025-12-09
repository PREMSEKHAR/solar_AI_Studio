
import React, { useState, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { Button } from './components/Button';
import { Input } from './components/Input';
import { SolarMap } from './components/SolarMap';
import { SavingsChart } from './components/SavingsChart';
import { fetchSolarPotential, getGeocode } from './services/solarService';
import { generateSolarReport } from './services/geminiService';
import { AppState, SolarReportData } from './types';
import { MOCK_MONTHLY_PRODUCTION, DEMO_ADDRESS_STR, API_KEY } from './constants';
import { 
  MapPin, 
  ArrowRight, 
  Leaf, 
  Zap, 
  DollarSign, 
  CheckCircle2,
  Sparkles,
} from 'lucide-react';

// Define global handler immediately to catch early errors outside React lifecycle
if (typeof window !== 'undefined') {
  (window as any).gm_authFailure = () => {
    console.warn("Google Maps API Key invalid or not enabled. Fallback mode activated.");
    (window as any).googleMapsAuthFailed = true;
    window.dispatchEvent(new Event('map-auth-failure'));
  };
}

const App: React.FC = () => {
  const [state, setState] = useState<AppState>(AppState.HOME);
  const [addressInput, setAddressInput] = useState(DEMO_ADDRESS_STR);
  const [monthlyBill, setMonthlyBill] = useState(150);
  const [report, setReport] = useState<SolarReportData | null>(null);
  const [loadingStep, setLoadingStep] = useState<string>('');

  // Dynamically load Google Maps script using the correct API KEY
  useEffect(() => {
    const scriptId = 'google-maps-script';

    // Check if script is already present or loaded
    if (document.getElementById(scriptId) || (window as any).google?.maps) {
      return;
    }

    if (API_KEY) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = `https://maps.googleapis.com/maps/api/js?key=${API_KEY}&libraries=places`;
      script.async = true;
      script.defer = true;
      script.onerror = () => {
         console.warn("Google Maps script failed to load.");
         (window as any).googleMapsAuthFailed = true;
         window.dispatchEvent(new Event('map-auth-failure'));
      };
      document.head.appendChild(script);
    } else {
      console.warn("API Key not found. Google Maps features will fall back to mock data.");
      (window as any).googleMapsAuthFailed = true;
    }
  }, []);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressInput) return;

    setState(AppState.ANALYZING);
    setLoadingStep('Locating property...');

    try {
      // 1. Geocode
      // This now includes a golden path for the demo address to ensure success
      const addressData = await getGeocode(addressInput);
      setLoadingStep('Analyzing roof structure...');
      
      // 2. Fetch Solar Data (Real API or Simulation)
      const financials = await fetchSolarPotential(addressData, monthlyBill);
      setLoadingStep('Generative AI is reviewing local incentives...');

      // 3. Gemini Analysis
      const geminiAnalysis = await generateSolarReport(addressData.address, financials);
      
      setReport({
        address: addressData,
        financials,
        geminiAnalysis,
        monthlyProduction: MOCK_MONTHLY_PRODUCTION // In real app, this comes from Solar API
      });
      
      setState(AppState.REPORT);
    } catch (error) {
      console.error(error);
      alert('Failed to analyze location. Please try again.');
      setState(AppState.HOME);
    }
  };

  const renderHome = () => (
    <div className="min-h-screen bg-slate-50 pt-20">
      <div className="relative isolate overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80">
          <div className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-yellow-300 to-emerald-300 opacity-30 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]" />
        </div>

        <div className="mx-auto max-w-7xl px-6 pb-24 pt-10 sm:pb-32 lg:flex lg:px-8 lg:py-40">
          <div className="mx-auto max-w-2xl lg:mx-0 lg:max-w-xl lg:flex-shrink-0 lg:pt-8">
            <div className="mt-24 sm:mt-32 lg:mt-16">
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/10 mb-6">
                <Sparkles className="mr-2 h-4 w-4" /> AI-Powered Solar Estimates
              </span>
            </div>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-slate-900 sm:text-6xl">
              Power your home with <span className="text-emerald-600">precision.</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-slate-600">
              Helios uses Google Earth imagery and Gemini AI to design a solar system tailored to your roof in seconds. No sales calls, just data.
            </p>
            <div className="mt-10 flex flex-col gap-y-4">
              <form onSubmit={handleAnalyze} className="relative w-full max-w-md">
                <Input
                  placeholder="Enter your street address..."
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  icon={<MapPin className="h-5 w-5" />}
                  className="pr-32"
                />
                <div className="absolute right-1 top-1 bottom-1">
                  <Button type="submit" size="sm" className="h-full rounded-full">
                    Get Estimate
                  </Button>
                </div>
              </form>
              <p className="text-xs text-slate-500 pl-4">
                Try "2130 Ranch View Drive, Rocklin, CA, USA"
              </p>
            </div>
          </div>
          <div className="mx-auto mt-16 flex max-w-2xl sm:mt-24 lg:ml-10 lg:mt-0 lg:mr-0 lg:max-w-none lg:flex-none xl:ml-32">
            <div className="max-w-3xl flex-none sm:max-w-5xl lg:max-w-none">
              <img
                src="https://picsum.photos/1200/800"
                alt="App screenshot"
                className="w-[76rem] rounded-2xl bg-white/5 shadow-2xl ring-1 ring-white/10"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderAnalyzing = () => (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center pt-20 px-4">
      <div className="w-full max-w-md text-center space-y-8">
        <div className="relative w-32 h-32 mx-auto">
          <div className="absolute inset-0 border-4 border-slate-200 rounded-full"></div>
          <div className="absolute inset-0 border-4 border-emerald-500 rounded-full border-t-transparent animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <SunIcon className="h-12 w-12 text-yellow-400 animate-pulse" />
          </div>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Analyzing your roof</h2>
          <p className="text-slate-500 animate-pulse">{loadingStep}</p>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 text-left space-y-2">
          <div className="flex items-center space-x-3 text-sm text-slate-600">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>Calculating roof surface area</span>
          </div>
          <div className="flex items-center space-x-3 text-sm text-slate-600">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            <span>Measuring local sun hours</span>
          </div>
          <div className="flex items-center space-x-3 text-sm text-slate-600">
            <CheckCircle2 className={`h-4 w-4 ${loadingStep.includes('incentives') ? 'text-emerald-500' : 'text-slate-300'}`} />
            <span>Checking Gemini for incentives</span>
          </div>
        </div>
      </div>
    </div>
  );

  const renderReport = () => {
    if (!report) return null;

    return (
      <div className="min-h-screen bg-slate-50 pt-24 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          {/* Header Section */}
          <div className="flex flex-col md:flex-row md:items-center justify-between mb-10 gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">Your Solar Analysis</h1>
              <div className="flex items-center text-slate-500 mt-2">
                <MapPin className="h-4 w-4 mr-1" />
                {report.address.address}
              </div>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setState(AppState.HOME)}>New Search</Button>
              <Button onClick={() => window.print()}>Save Design</Button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left Column: Visuals & AI */}
            <div className="lg:col-span-2 space-y-8">
              
              {/* Map Card */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden h-[400px]">
                 <SolarMap lat={report.address.lat} lng={report.address.lng} panels={report.financials.panels} />
              </div>

              {/* Gemini AI Insight Card */}
              <div className="bg-emerald-900 rounded-3xl p-8 text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 p-32 bg-emerald-500 rounded-full blur-3xl opacity-20 -mr-16 -mt-16"></div>
                <div className="relative z-10">
                  <div className="flex items-center space-x-2 mb-4">
                    <Sparkles className="h-5 w-5 text-yellow-300" />
                    <span className="text-emerald-200 font-medium uppercase tracking-wider text-xs">AI Executive Summary</span>
                  </div>
                  <p className="text-lg leading-relaxed font-light">
                    "{report.geminiAnalysis}"
                  </p>
                </div>
              </div>

              {/* Production Chart */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
                <h3 className="text-lg font-semibold text-slate-900 mb-6">Estimated Energy Production (kWh)</h3>
                <SavingsChart monthlyProduction={report.monthlyProduction} />
              </div>
            </div>

            {/* Right Column: Stats & Financials */}
            <div className="space-y-6">
              
              {/* Key Metrics */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-6">
                <h3 className="text-lg font-semibold text-slate-900 mb-4">System Design</h3>
                <div className="grid grid-cols-2 gap-4">
                  <StatCard 
                    label="System Size" 
                    value={`${report.financials.systemSizeKw} kW`} 
                    icon={<Zap className="h-5 w-5 text-yellow-500" />} 
                  />
                  <StatCard 
                    label="Panel Count" 
                    value={report.financials.panelsCount.toString()} 
                    icon={<div className="h-5 w-5 rounded-sm border-2 border-slate-800 bg-slate-800" />} 
                  />
                  <StatCard 
                    label="CO2 Offset" 
                    value={`${report.financials.co2OffsetTons} t`} 
                    icon={<Leaf className="h-5 w-5 text-emerald-500" />} 
                  />
                  <StatCard 
                    label="Payback" 
                    value={`${report.financials.paybackPeriodYears} yrs`} 
                    icon={<DollarSign className="h-5 w-5 text-emerald-600" />} 
                  />
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="bg-white rounded-3xl shadow-sm border border-slate-200 p-8">
                <h3 className="text-xl font-bold text-slate-900 mb-6">Projected Savings</h3>
                
                <div className="space-y-6">
                  <div className="flex justify-between items-end border-b border-slate-100 pb-4">
                    <span className="text-slate-500">Current Monthly Bill</span>
                    <span className="text-xl font-medium text-slate-900">${report.financials.monthlyBill}</span>
                  </div>
                  <div className="flex justify-between items-end border-b border-slate-100 pb-4">
                    <span className="text-slate-500">New Solar Payment</span>
                    <span className="text-xl font-medium text-emerald-600">~${Math.round(report.financials.monthlyBill * 0.6)}</span>
                  </div>
                  
                  <div className="pt-4">
                    <p className="text-sm text-slate-500 mb-1">20-Year Net Savings</p>
                    <p className="text-4xl font-bold text-emerald-600">
                      ${report.financials.estimatedSavings20Years.toLocaleString()}
                    </p>
                  </div>

                  <Button className="w-full mt-4" size="lg">
                    Schedule Site Visit <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <Navbar />
      {state === AppState.HOME && renderHome()}
      {state === AppState.ANALYZING && renderAnalyzing()}
      {state === AppState.REPORT && renderReport()}
    </>
  );
};

// Helper Component for Stats
const StatCard = ({ label, value, icon }: { label: string, value: string, icon: React.ReactNode }) => (
  <div className="p-4 bg-slate-50 rounded-2xl">
    <div className="flex items-center space-x-2 mb-2">
      {icon}
      <span className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</span>
    </div>
    <div className="text-xl font-bold text-slate-900">{value}</div>
  </div>
);

// Helper Icon
const SunIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M12 2.25a.75.75 0 01.75.75v2.25a.75.75 0 01-1.5 0V3a.75.75 0 01.75-.75zM7.5 12a4.5 4.5 0 119 0 4.5 4.5 0 01-9 0zM18.894 6.166a.75.75 0 00-1.06-1.06l-1.591 1.59a.75.75 0 101.06 1.061l1.591-1.59zM21.75 12a.75.75 0 01-.75.75h-2.25a.75.75 0 010-1.5H21a.75.75 0 01.75.75zM17.834 18.894a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 10-1.061 1.06l1.59 1.591zM12 18a.75.75 0 01.75.75V21a.75.75 0 01-1.5 0v-2.25A.75.75 0 0112 18zM7.758 17.303a.75.75 0 00-1.061-1.06l-1.591 1.59a.75.75 0 001.06 1.061l1.591-1.59zM6 12a.75.75 0 01-.75.75H3a.75.75 0 010-1.5h2.25A.75.75 0 016 12zM6.697 7.757a.75.75 0 001.06-1.06l-1.59-1.591a.75.75 0 00-1.061 1.06l1.59 1.591z" />
  </svg>
);

export default App;
