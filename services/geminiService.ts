
import { GoogleGenAI, Type } from "@google/genai";
import { MealAnalysis } from "../types";

export const analyzeMealImage = async (base64Image: string): Promise<MealAnalysis> => {
  const apiKey = process.env.API_KEY;
  
  if (!apiKey) {
    throw new Error("Missing API Key. Please configure VITE_GEMINI_API_KEY.");
  }

  const ai = new GoogleGenAI({ apiKey });
  
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: "image/jpeg",
            data: base64Image.split(',')[1] || base64Image
          }
        },
        {
          text: "Analyze this meal image. Identify the meal name, list all ingredients with estimated amounts, and calculate macronutrients (protein, carbs, fat in grams) and total calories for each ingredient. Ensure the response follows the provided schema."
        }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          ingredients: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, description: "A unique identifier" },
                name: { type: Type.STRING },
                amount: { type: Type.STRING },
                protein: { type: Type.NUMBER },
                carbs: { type: Type.NUMBER },
                fat: { type: Type.NUMBER },
                calories: { type: Type.NUMBER }
              },
              required: ["id", "name", "amount", "protein", "carbs", "fat", "calories"]
            }
          }
        },
        required: ["name", "ingredients"]
      }
    }
  });

  const rawText = response.text;
  if (!rawText) throw new Error("Empty response from AI");

  try {
    const data = JSON.parse(rawText);
    
    // Calculate totals server-side (well, client-side but from the list)
    const totalMacros = data.ingredients.reduce((acc: any, ing: any) => ({
      protein: acc.protein + (ing.protein || 0),
      carbs: acc.carbs + (ing.carbs || 0),
      fat: acc.fat + (ing.fat || 0),
      calories: acc.calories + (ing.calories || 0)
    }), { protein: 0, carbs: 0, fat: 0, calories: 0 });

    return {
      ...data,
      totalMacros
    };
  } catch (err) {
    console.error("Failed to parse Gemini response:", rawText);
    throw new Error("Invalid format received from AI");
  }
};
