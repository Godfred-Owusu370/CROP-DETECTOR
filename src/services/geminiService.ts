import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export interface DiagnosisResult {
  crop: string;
  status: 'Healthy' | 'Diseased';
  disease: string | 'None';
  cause: string;
  severity: 'Low' | 'Moderate' | 'High' | 'N/A';
  confidence: number;
  recommendations: {
    immediate: string[];
    preventive: string[];
  };
  symptoms?: string;
}

export async function analyzePlantImage(base64Image: string, mimeType: string): Promise<DiagnosisResult> {
  const model = "gemini-3-flash-preview";
  
  const prompt = `
    You are an advanced agricultural AI assistant. Analyze this plant leaf/crop image.
    Follow these steps:
    1. Identify crop type.
    2. Examine for symptoms (leaf spots, discoloration, wilting, mold).
    3. Determine health status.
    4. If diseased: name it, likely cause, severity.
    5. Provide recommendations (Immediate and Preventive).
    6. Provide confidence level (0-100).

    Return the analysis strictly in JSON format with this structure:
    {
      "crop": "crop name",
      "status": "Healthy" | "Diseased",
      "disease": "disease name or None",
      "cause": "fungal/bacterial/viral/pest/environmental",
      "severity": "Low" | "Moderate" | "High" | "N/A",
      "confidence": 85,
      "recommendations": {
        "immediate": ["action 1", "action 2"],
        "preventive": ["action 1", "action 2"]
      },
      "symptoms": "description of visible symptoms"
    }
  `;

  try {
    const response = await ai.models.generateContent({
      model,
      contents: {
        parts: [
          { inlineData: { data: base64Image, mimeType } },
          { text: prompt }
        ]
      },
      config: {
        responseMimeType: "application/json",
      }
    });

    const resultText = response.text;
    if (!resultText) throw new Error("No response from AI");
    
    return JSON.parse(resultText) as DiagnosisResult;
  } catch (error) {
    console.error("AI Analysis Error:", error);
    throw error;
  }
}
