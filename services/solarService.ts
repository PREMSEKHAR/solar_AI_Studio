import { AddressData, SolarFinancials, SolarPanel } from '../types';
import { DEMO_ADDRESS_STR, DEMO_COORDS, API_KEY } from '../constants';

const SOLAR_API_BASE = 'https://solar.googleapis.com/v1/buildingInsights:findClosest';

/**
 * Calls the real Google Solar API or falls back to simulation
 */
export const fetchSolarPotential = async (location: AddressData, monthlyBill: number): Promise<SolarFinancials> => {
  let financials: SolarFinancials;

  try {
    if (API_KEY) {
      // 1. Try Real Solar API
      const response = await fetch(
        `${SOLAR_API_BASE}?location.latitude=${location.lat}&location.longitude=${location.lng}&requiredQuality=HIGH&key=${API_KEY}`
      );

      if (response.ok) {
        const data = await response.json();
        financials = parseSolarApiResponse(data, monthlyBill);
      } else {
        console.warn(`Solar API Error ${response.status}: ${response.statusText}. Using fallback.`);
        financials = simulateSolarCalculation(monthlyBill);
      }
    } else {
      financials = simulateSolarCalculation(monthlyBill);
    }
  } catch (error) {
    console.error("Failed to fetch from Solar API, using fallback calculation.", error);
    financials = simulateSolarCalculation(monthlyBill);
  }

  // Inject Golden Path Panels for Demo Address
  // Only if we are falling back (API didn't give us specific panels) OR if we want to force the visual improvement
  const isDemoLocation = (location.address === DEMO_ADDRESS_STR || (Math.abs(location.lat - DEMO_COORDS.lat) < 0.0001));
  
  if (isDemoLocation) {
     // We overwrite the panels with our "Perfected" algorithm for the demo
     // This ensures the user sees the best possible layout regardless of API issues
    financials.panels = getDemoPanels();
    financials.panelsCount = financials.panels.length;
    financials.systemSizeKw = Number((financials.panels.length * 0.4).toFixed(1));
  }

  return financials;
};

/**
 * Parses the raw Solar API response into our app's format
 */
const parseSolarApiResponse = (data: any, monthlyBill: number): SolarFinancials => {
  const solarPotential = data.solarPotential;
  const maxPanels = solarPotential.maxArrayPanelsCount || 20;
  
  const targetSystemSizeKw = (monthlyBill / 0.18) / 1350 * 12; 
  const maxSystemSizeKw = maxPanels * 0.4; 
  const optimizedSystemSizeKw = Math.min(targetSystemSizeKw, maxSystemSizeKw);
  
  const annualProduction = optimizedSystemSizeKw * 1500; 
  const savingsPerYear = annualProduction * 0.20; 
  
  // Try to use real panels from API if available
  let realPanels: SolarPanel[] = [];
  if (solarPotential.solarPanels) {
      // Limit to the number of panels we actually need
      const count = Math.ceil(optimizedSystemSizeKw / 0.4);
      realPanels = solarPotential.solarPanels.slice(0, count).map((p:any) => ({
          center: { lat: p.center.latitude, lng: p.center.longitude },
          orientation: p.orientation === 'LANDSCAPE' ? 'LANDSCAPE' : 'PORTRAIT',
          tilt: p.tilt,
          azimuth: p.azimuth
      }));
  }

  return {
    systemSizeKw: Number(optimizedSystemSizeKw.toFixed(1)),
    monthlyBill: monthlyBill,
    estimatedSavings20Years: Math.round(savingsPerYear * 20 * 1.05),
    paybackPeriodYears: Number((14000 / savingsPerYear).toFixed(1)),
    panelsCount: Math.ceil(optimizedSystemSizeKw / 0.4),
    co2OffsetTons: Number((annualProduction * 0.0007).toFixed(1)),
    panels: realPanels.length > 0 ? realPanels : undefined
  };
};

/**
 * Fallback calculation
 */
const simulateSolarCalculation = (monthlyBill: number): SolarFinancials => {
  const baseSystemSize = (monthlyBill / 0.15) / 130; 
  const optimizedSystemSize = Math.max(3, Math.min(baseSystemSize, 15)); 
  const annualProduction = optimizedSystemSize * 1450; 
  const savingsPerYear = annualProduction * 0.18; 
  
  return {
    systemSizeKw: Number(optimizedSystemSize.toFixed(1)),
    monthlyBill: monthlyBill,
    estimatedSavings20Years: Math.round(savingsPerYear * 20 * 1.03), 
    paybackPeriodYears: Number((12000 / savingsPerYear).toFixed(1)), 
    panelsCount: Math.ceil(optimizedSystemSize * 2.5), 
    co2OffsetTons: Number((annualProduction * 0.0007).toFixed(1)),
    panels: [] 
  };
};

export const getGeocode = async (address: string): Promise<AddressData> => {
  if (address.toLowerCase().includes("ranch view") || address.toLowerCase().includes("2130")) {
    return {
      address: DEMO_ADDRESS_STR,
      ...DEMO_COORDS
    };
  }

  const fallbackData = {
    address: address || "1600 Amphitheatre Parkway, Mountain View, CA",
    lat: 34.0522,
    lng: -118.2437
  };

  const google = (window as any).google;
  if ((window as any).googleMapsAuthFailed || !google || !google.maps || !google.maps.Geocoder) {
    return fallbackData;
  }

  const geocoder = new google.maps.Geocoder();
  return new Promise((resolve) => {
    geocoder.geocode({ address }, (results: any, status: any) => {
      if (status === 'OK' && results && results[0]) {
        resolve({
          address: results[0].formatted_address,
          lat: results[0].geometry.location.lat(),
          lng: results[0].geometry.location.lng(),
        });
      } else {
        resolve(fallbackData);
      }
    });
  });
};

// ============================================================================
//  PANEL PLACEMENT ALGORITHM (ADJUSTED)
// ============================================================================

const getDemoPanels = (): SolarPanel[] => {
  const panels: SolarPanel[] = [];
  
  // Center of the house (2130 Ranch View Drive)
  const startLat = DEMO_COORDS.lat;
  const startLng = DEMO_COORDS.lng;

  // Conversion constants for Rocklin, CA (approx 38.8 deg N)
  // 1 degree latitude ~= 111,132 meters
  // 1 degree longitude ~= 87,400 meters (at this latitude)
  const METERS_PER_LAT = 111132;
  const METERS_PER_LNG = 87400;

  /**
   * Helper: Calculate new Lat/Lng based on meter offsets from center
   * @param northMeters - Positive is North, Negative is South
   * @param eastMeters - Positive is East, Negative is West
   */
  const placePanel = (northMeters: number, eastMeters: number, azimuth: number) => {
    return {
      center: {
        lat: startLat + (northMeters / METERS_PER_LAT),
        lng: startLng + (eastMeters / METERS_PER_LNG)
      },
      orientation: 'PORTRAIT' as const,
      tilt: 20,
      azimuth: azimuth
    };
  };

  // --- ARRAY 1: WEST WING (Main Large Roof) ---
  // Shifted 5m North and 7m West from center to be safely on the roof.
  // 3x4 Grid (12 Panels)
  const group1North = 5.0;
  const group1East = -7.0;
  
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 3; col++) {
      // Gap in the pattern for visual variety / realistic obstruction avoidance
      if (row === 0 && col === 2) continue; 

      panels.push(placePanel(
        group1North - (row * 1.65), // Moving South (1.65m per row)
        group1East + (col * 1.05),  // Moving East (1.05m per col)
        250 // West-South-West Facing
      ));
    }
  }

  // --- ARRAY 2: EAST WING (Upper Right Roof) ---
  // Shifted 8m North and 3m East.
  // 2x4 Grid (8 Panels)
  const group2North = 8.0;
  const group2East = 3.0;

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      panels.push(placePanel(
        group2North - (row * 1.65),
        group2East + (col * 1.05),
        160 // South-East Facing
      ));
    }
  }

  // PREVIOUS "GROUP 4" (Ground/Patio panels) REMOVED COMPLETELY.

  return panels;
};