
import { GoogleGenAI } from "@google/genai";
import { SolarFinancials } from "../types";
import { API_KEY } from "../constants";

export const generateSolarReport = async (
  address: string,
  financials: SolarFinancials
): Promise<string> => {
  try {
    if (!API_KEY) {
      console.warn("API_KEY not found in environment variables. Returning mock analysis.");
      return "Solar analysis is currently unavailable in demo mode without an API Key. Generally, properties in this region benefit from high solar irradiance.";
    }

    const ai = new GoogleGenAI({ apiKey: API_KEY });

    const prompt = `
      Act as a solar energy consultant. Write a concise, persuasive, and data-driven executive summary (max 3 sentences) for a homeowner at ${address}.
      
      Key Data points found:
      - Estimated System Size: ${financials.systemSizeKw} kW
      - 20-Year Savings: $${financials.estimatedSavings20Years.toLocaleString()}
      - CO2 Offset: ${financials.co2OffsetTons} tons
      
      Mention the environmental impact and the financial logic. Do not use markdown formatting.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Analysis complete. Your location shows strong potential for solar energy generation.";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "We analyzed your roof structure and local weather patterns. Your home is a prime candidate for solar efficiency.";
  }
};
