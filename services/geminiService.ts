
import { GoogleGenAI, Type } from "@google/genai";
import { MatchType, SocialResult } from "../types";

/**
 * Derives potential social media handles from an email address using Gemini AI.
 */
export const findUsernamesFromEmail = async (email: string): Promise<string[]> => {
  const prefix = email.split('@')[0] || email;
  
  if (!process.env.API_KEY) {
    console.warn("Gemini API Key missing. Falling back to default email prefix handle.");
    return [prefix];
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Suggest a list of likely social media usernames (handles) for someone with the email address "${email}". 
      Commonly, users take the prefix (before the @), or variations like "prefix_official", "realprefix", "prefix_dev", etc. 
      Analyze the email prefix and domain for clues about their digital identity.
      Return at least 5 distinct variations.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            handles: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'Likely social handles associated with this email'
            }
          },
          required: ["handles"]
        },
      },
    });

    const textOutput = response.text;
    if (!textOutput) {
      throw new Error("Empty response received from Gemini API during handle derivation.");
    }

    const result = JSON.parse(textOutput);
    const handles: string[] = Array.isArray(result.handles) ? result.handles : [];
    
    const uniqueHandles = Array.from(new Set([prefix, ...handles])).filter(h => h.length > 0);
    return uniqueHandles;
  } catch (error) {
    console.error("Gemini Email Mapping Error Detail:", {
      email,
      message: error instanceof Error ? error.message : "Unknown error"
    });
    return [prefix];
  }
};

/**
 * Analyzes an image to extract visual identity markers, potential handles, or name clues.
 * Uses advanced multi-modal logic to simulate high-fidelity facial and visual recognition.
 */
export const analyzeVisualIdentity = async (base64Image: string): Promise<{ handles: string[]; details: string }> => {
  if (!process.env.API_KEY) {
    return { handles: [], details: "API Key missing for visual analysis." };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const imagePart = {
      inlineData: {
        mimeType: 'image/jpeg',
        data: base64Image,
      },
    };
    const textPart = {
      text: `Perform a deep visual identity scan on this image. 
      1. Identify potential social media handles or name variations based on visual traits, clothing text, background clues, or facial features (heuristics).
      2. Provide a short description of the subject for search context.
      Return the data in a structured JSON format. 
      Include 5-10 handle variations.`,
    };

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: { parts: [imagePart, textPart] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            handles: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            details: {
              type: Type.STRING,
            }
          },
          required: ["handles", "details"]
        },
      },
    });

    const result = JSON.parse(response.text || '{}');
    return {
      handles: result.handles || [],
      details: result.details || "No significant markers found."
    };
  } catch (error) {
    console.error("Gemini Visual Analysis Error:", error);
    return { handles: [], details: "Visual scan failed due to processing error." };
  }
};

/**
 * Analyzes the similarity between two handles to determine match confidence.
 */
export const analyzeSimilarity = async (
  targetUsername: string, 
  foundUsername: string, 
  platform: string
): Promise<{ confidence: number; reason: string; matchType: MatchType }> => {
  
  const performHeuristicCheck = () => {
    const target = targetUsername.toLowerCase();
    const found = foundUsername.toLowerCase();
    const isExact = target === found;
    const isPartial = found.includes(target) || target.includes(found);

    if (isExact) {
      return {
        confidence: 100,
        reason: "Exact match confirmed via direct comparison.",
        matchType: MatchType.STRONG
      };
    } else if (isPartial) {
      return {
        confidence: 85,
        reason: "High similarity detected via substantial substring overlap.",
        matchType: MatchType.STRONG
      };
    } else {
      return {
        confidence: 45,
        reason: "Generic variation detected.",
        matchType: MatchType.SIMILAR
      };
    }
  };

  if (!process.env.API_KEY) {
    return performHeuristicCheck();
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Analyze the similarity between the target handle "${targetUsername}" and the discovered handle "${foundUsername}" on the platform "${platform}".`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            confidence: { type: Type.NUMBER },
            reason: { type: Type.STRING },
            matchType: { type: Type.STRING }
          },
          required: ["confidence", "reason", "matchType"]
        },
      },
    });

    const result = JSON.parse(response.text || '{}');
    return {
      confidence: typeof result.confidence === 'number' ? result.confidence : 50,
      reason: result.reason || "AI analysis completed.",
      matchType: result.matchType === "STRONG" ? MatchType.STRONG : MatchType.SIMILAR
    };
  } catch (error) {
    return performHeuristicCheck();
  }
};
