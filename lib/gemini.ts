import { GoogleGenAI } from "@google/genai";
import { ExpenseRequest } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const enhanceDescription = async (text: string): Promise<string> => {
  if (!text.trim()) return "";
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `You are an assistant for a school expense management system. Rewrite the following expense description to be more professional, clear, and detailed, suitable for financial approval. Keep it concise (under 30 words). Input: "${text}"`,
    });
    return response.text?.trim().replace(/^"|"$/g, '') || text;
  } catch (error) {
    console.error("Gemini enhance error:", error);
    return text;
  }
};

export const analyzeRequest = async (req: ExpenseRequest): Promise<string> => {
  try {
    const prompt = `
      As a strict financial auditor for a school network, analyze this expense request:
      - School: ${req.schoolName}
      - Category: ${req.category}
      - Amount: INR ${req.amount}
      - Description: "${req.description}"
      - Date: ${req.expenseDate}

      Provide a brief assessment (max 60 words) covering:
      1. Category appropriateness.
      2. Amount reasonableness.
      3. Potential red flags.
      
      Output as a concise list.
    `;
    
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: prompt,
    });
    return response.text || "Could not generate analysis.";
  } catch (error) {
    console.error("Gemini analysis error:", error);
    return "AI Analysis unavailable at this time.";
  }
};