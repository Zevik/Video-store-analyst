import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

const API_KEY = process.env.GEMINI_API_KEY;

export async function analyzeStoreVideo(videoBase64: string, mimeType: string): Promise<string> {
  if (!API_KEY) {
    throw new Error("Gemini API key is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey: API_KEY });
  
  const prompt = `
    You are an expert retail store auditor. Analyze the provided video of a toy store and generate a detailed audit report.
    
    Focus on identifying the following deficiencies:
    1. Missing prices on shelves: Look for items or shelf edges where price tags are clearly absent.
    2. Empty or messy shelves: Identify areas where stock is low, shelves are bare, or products are disorganized.
    3. Items on the floor: Note any toys, boxes, or trash that are on the floor and shouldn't be.
    4. Display disorder: Identify any other prominent anomalies, such as broken displays, blocked aisles, or safety hazards.
    
    Structure your report as follows:
    # Toy Store Audit Report
    
    ## Executive Summary
    A brief overview of the store's overall condition.
    
    ## Key Findings
    ### 1. Pricing Accuracy
    [Details about missing prices]
    
    ### 2. Shelf Maintenance & Stocking
    [Details about empty or messy shelves]
    
    ### 3. Floor Safety & Cleanliness
    [Details about items on the floor]
    
    ### 4. Other Display Anomalies
    [Details about other issues]
    
    ## Recommendations
    Actionable steps to improve the store's presentation and operations.
    
    Be specific and professional. If you don't see a specific issue, mention that the area appears well-maintained.
  `;

  try {
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inlineData: {
                mimeType: mimeType,
                data: videoBase64,
              },
            },
          ],
        },
      ],
    });

    return response.text || "No analysis results returned.";
  } catch (error) {
    console.error("Error analyzing video:", error);
    throw new Error("Failed to analyze the video. Please try again.");
  }
}
