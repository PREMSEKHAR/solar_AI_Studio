
// CONFIGURATION
// --------------------------------------------------------------------------
// PASTE YOUR GOOGLE CLOUD API KEY HERE inside the quotes.
// Ensure you have enabled the following APIs in Google Cloud Console:
// 1. Maps JavaScript API
// 2. Solar API
// 3. Geocoding API
// 4. Gemini API (Generative Language API)

// We prioritize the hardcoded key here to ensure your custom Maps key is used 
// instead of the default environment key which might only support Gemini.
export const API_KEY = "AIzaSyCfCfbCoRIPUcByBD5puZ2p5G3GhXnqVU8" || process.env.API_KEY; 
// --------------------------------------------------------------------------


// Fallback data if API keys are missing or limits reached
export const MOCK_MONTHLY_PRODUCTION = [
  320, 350, 420, 500, 580, 620, 650, 610, 540, 460, 360, 310
];

export const MOCK_ANALYSIS = `Based on the location's high solar irradiance and favorable local net metering policies, this property is an excellent candidate for solar adoption. The roof orientation provides 92% efficiency, and local incentives could reduce installation costs by up to 30%.`;

export const THEME = {
  primary: 'emerald',
  accent: 'yellow',
};

// Specific Demo Data for 2130 Ranch View Drive
export const DEMO_ADDRESS_STR = "2130 Ranch View Drive, Rocklin, CA, USA";
export const DEMO_COORDS = { lat: 38.8258356, lng: -121.2629337 };
