import { GoogleGenAI, Type } from '@google/genai';
import { WHOLE_FOOD_LIBRARY } from '../data/wholeFoods';
import type { MealBreakdown, MealScanComponent } from '../types/fitness';
import {
  matchWholeFoodFuzzy,
  offProductToMatchedFood,
  parseGeminiMealResponse,
  wholeFoodToMatchedFood,
  type GeminiMealScanRawResult,
} from './mealScan';
import { searchOpenFoodFacts } from './openFoodFacts';
import { bestGenericFoodMatch } from './foodSearch';

const MEAL_SCAN_MODEL = 'gemini-3.5-flash-lite';

const MEAL_SCAN_SYSTEM_INSTRUCTION = `You identify foods and realistic portion sizes from meal photos for a fitness nutrition tracker.
Rules:
1. Break the meal down into individual visible ingredients/components and estimate realistic cooked/served weight in grams.
2. NEVER calculate, estimate, or include calories, protein, carbohydrates, or fat numbers. Return ONLY food names, roles, estimatedGrams, searchTerm, brief notes, and short clarifying questions.
3. Always include a "cooking_fat" component whenever any item appears fried, pan-fried, sautéed, roasted, oily/glossy, or cooked with oil/butter. Even if the fat is not directly visible, add a sensible default (5 to 10 g) and mention in notes that it is an estimate (e.g. "visible shine - oil or butter likely").
4. Keep searchTerm concise and common (e.g. "egg whole", "potato fried", "olive oil", "chicken breast", "white rice", "cheddar", "butter").
5. If the photo does not show food or is too blurry/unrecognisable, return an empty components array.`;

function parseDataUrlParts(dataUrl: string): { mimeType: string; data: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (match) {
    return {
      mimeType: match[1] || 'image/jpeg',
      data: match[2],
    };
  }
  return {
    mimeType: 'image/jpeg',
    data: dataUrl,
  };
}

function formatGeminiError(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  const lower = msg.toLowerCase();
  if (lower.includes('403') || lower.includes('permission_denied')) {
    return 'API key was rejected (403). Check that your Gemini API key is valid in Settings.';
  }
  if (lower.includes('400') || lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return 'Invalid Gemini API key. Check the key saved in Settings.';
  }
  if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return 'Gemini API quota reached (429). Wait a moment and try again.';
  }
  if (lower.includes('network') || lower.includes('failed to fetch')) {
    return 'Network error reaching Gemini. Check your internet connection.';
  }
  return msg || 'Failed to contact Gemini.';
}

export async function testGeminiApiKey(
  apiKey: string,
): Promise<{ ok: boolean; message: string }> {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return { ok: false, message: 'Enter a Gemini API key first.' };
  }
  try {
    const ai = new GoogleGenAI({ apiKey: trimmed });
    const response = await Promise.race([
      ai.models.generateContent({
        model: MEAL_SCAN_MODEL,
        contents: 'Reply with the single word OK.',
      }),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini did not answer within 20 seconds. Check your internet connection and try again.')), 20000),
      ),
    ]);
    const text = (response.text ?? '').trim();
    if (!text) {
      return { ok: true, message: 'API key connected to Gemini.' };
    }
    return { ok: true, message: 'Key works — meal scanning is ready.' };
  } catch (err) {
    return { ok: false, message: formatGeminiError(err) };
  }
}

export type AnalyzeMealOutcome =
  | { ok: true; breakdown: MealBreakdown }
  | { ok: false; error: string; isApiError?: boolean };

export async function analyzeMealPhotoWithGemini(
  apiKey: string,
  imageDataUrl: string,
): Promise<AnalyzeMealOutcome> {
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    return { ok: false, error: 'No Gemini API key configured.', isApiError: true };
  }

  let rawResult: GeminiMealScanRawResult;
  try {
    const ai = new GoogleGenAI({ apiKey: trimmedKey });
    const { mimeType, data } = parseDataUrlParts(imageDataUrl);

    const response = await ai.models.generateContent({
      model: MEAL_SCAN_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data,
            },
          },
          {
            text: 'Identify this meal, its individual ingredients with estimated grams, cooking fat if applicable, search terms, and any brief clarifying questions.',
          },
        ],
      },
      config: {
        systemInstruction: MEAL_SCAN_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dishName: {
              type: Type.STRING,
              description: 'Short plain-English dish name, e.g. "Egg omelette with potato".',
            },
            confidence: {
              type: Type.STRING,
              description: 'One of: high, medium, low.',
            },
            components: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  role: {
                    type: Type.STRING,
                    description: 'One of: main, side, cooking_fat, condiment, drink.',
                  },
                  estimatedGrams: {
                    type: Type.NUMBER,
                    description: 'Estimated edible weight in grams.',
                  },
                  searchTerm: {
                    type: Type.STRING,
                    description: 'Simple ingredient search term.',
                  },
                  notes: { type: Type.STRING },
                },
                required: ['name', 'role', 'estimatedGrams', 'searchTerm'],
              },
            },
            questions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
          },
          required: ['dishName', 'confidence', 'components', 'questions'],
        },
      },
    });

    const parsed = parseGeminiMealResponse(response.text ?? '');
    if (!parsed.ok) {
      return { ok: false, error: parsed.error };
    }
    rawResult = parsed.result;
  } catch (err) {
    return { ok: false, error: formatGeminiError(err), isApiError: true };
  }

  // Auto-match each recognized component against local Whole Foods first, then Open Food Facts
  const components: MealScanComponent[] = await Promise.all(
    rawResult.components.map(async (comp, idx) => {
      const localMatch =
        matchWholeFoodFuzzy(comp.searchTerm, WHOLE_FOOD_LIBRARY) ??
        matchWholeFoodFuzzy(comp.name, WHOLE_FOOD_LIBRARY) ??
        bestGenericFoodMatch(comp.searchTerm) ??
        bestGenericFoodMatch(comp.name);

      if (localMatch) {
        return {
          id: `comp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
          name: comp.name,
          role: comp.role,
          grams: comp.estimatedGrams,
          searchTerm: comp.searchTerm,
          notes: comp.notes,
          matchedFood: wholeFoodToMatchedFood(localMatch),
          autoMatched: true,
        };
      }

      // Fall back to Open Food Facts when online
      let offMatch = null;
      if (typeof navigator === 'undefined' || navigator.onLine) {
        try {
          const results = await searchOpenFoodFacts(comp.searchTerm || comp.name);
          if (results.length > 0) {
            offMatch = offProductToMatchedFood(results[0]);
          }
        } catch {
          // Leave unmatched ("Choose food") on failure
        }
      }

      return {
        id: `comp-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        name: comp.name,
        role: comp.role,
        grams: comp.estimatedGrams,
        searchTerm: comp.searchTerm,
        notes: comp.notes,
        matchedFood: offMatch,
        autoMatched: Boolean(offMatch),
      };
    }),
  );

  return {
    ok: true,
    breakdown: {
      dishName: rawResult.dishName,
      confidence: rawResult.confidence,
      questions: rawResult.questions,
      components,
      isAiScan: true,
    },
  };
}
