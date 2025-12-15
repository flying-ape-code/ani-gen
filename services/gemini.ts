import { GoogleGenAI, Type } from "@google/genai";
import { Story, AnimeStyle, Character, Scene, AspectRatio } from "../types";
import { STYLE_PROMPTS } from "../constants";

// Helper to ensure API Key is present
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found. Please ensure the environment variable is set.");
  }
  return new GoogleGenAI({ apiKey });
};

// Helper: Retry Operation with Exponential Backoff
const withRetry = async <T>(
  operation: () => Promise<T>, 
  maxRetries: number = 3, 
  baseDelay: number = 2000
): Promise<T> => {
  let lastError: any;
  for (let i = 0; i <= maxRetries; i++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      const msg = error?.message || (typeof error === 'object' ? JSON.stringify(error) : String(error));
      
      const isRetryable = 
        msg.includes("429") || 
        msg.includes("quota") || 
        msg.includes("RESOURCE_EXHAUSTED") ||
        msg.includes("overloaded") ||
        msg.includes("500") || 
        msg.includes("Internal Server Error") ||
        msg.includes("503") ||
        msg.includes("Service Unavailable") ||
        msg.includes("Incomplete story data"); // Added custom retryable error

      if (i < maxRetries && isRetryable) {
        const delay = baseDelay * Math.pow(2, i);
        console.warn(`API Error (${msg}). Retrying in ${delay}ms... (Attempt ${i + 1}/${maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      throw error;
    }
  }
  throw lastError;
};

// Helper: Clean JSON string
const cleanJsonString = (text: string): string => {
  // Find the first '{' and the last '}'
  const startIndex = text.indexOf('{');
  const endIndex = text.lastIndexOf('}');
  
  if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
    return text.substring(startIndex, endIndex + 1);
  }
  return text; // Return original if pattern not found, let JSON.parse fail naturally
};

// 1. Generate Story Structure
export const generateStory = async (
  prompt: string, 
  style: AnimeStyle, 
  aspectRatio: AspectRatio
): Promise<Omit<Story, 'coverUrl'>> => {
  return withRetry(async () => {
    const ai = getClient();
    
    const systemInstruction = `
      You are an expert anime scriptwriter. 
      Create a short anime story based on the user's prompt. 
      The output must include a title, a short synopsis, a list of main characters with detailed visual descriptions (for consistency), and a sequence of 4-6 key scenes.
      Each scene must have a visual description suitable for video generation and a narration line.
      
      The character 'visualTraits' should be very descriptive (hair color, eye color, clothing, accessories) to ensure consistency when generated in different scenes.
      Provide specific 'role' (e.g. Protagonist) and 'personality' details for each character.
      
      IMPORTANT: Return valid JSON strictly following the schema. Do not add any markdown formatting or explanations outside the JSON.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Prompt: ${prompt}\nStyle: ${style}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            synopsis: { type: Type.STRING },
            characters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  name: { type: Type.STRING },
                  role: { type: Type.STRING, description: "Role in the story (e.g. Protagonist, Villain, Guide)" },
                  personality: { type: Type.STRING, description: "Detailed personality traits" },
                  visualTraits: { type: Type.STRING, description: "Physical appearance features" }
                }
              }
            },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  visualDescription: { type: Type.STRING, description: "Detailed visual description of the scene action and setting" },
                  narration: { type: Type.STRING, description: "Voiceover or subtitle text" },
                  charactersInvolved: { 
                    type: Type.ARRAY, 
                    items: { type: Type.STRING },
                    description: "Names of characters appearing in this scene"
                  }
                }
              }
            }
          }
        }
      }
    });

    if (!response.text) throw new Error("No text response from Gemini");
    
    // Robust JSON cleaning
    const cleanedText = cleanJsonString(response.text);
    
    let data;
    try {
        data = JSON.parse(cleanedText);
    } catch (e) {
        throw new Error(`Failed to parse JSON response: ${response.text.substring(0, 100)}...`);
    }

    // Strict Validation: If key arrays are empty, throw error to trigger retry
    if (!data.characters || !Array.isArray(data.characters) || data.characters.length === 0) {
        throw new Error("Incomplete story data: No characters generated.");
    }
    if (!data.scenes || !Array.isArray(data.scenes) || data.scenes.length === 0) {
        throw new Error("Incomplete story data: No scenes generated.");
    }

    // Sanitize
    const scenes = data.scenes.map((s: any) => ({
      ...s,
      charactersInvolved: Array.isArray(s.charactersInvolved) ? s.charactersInvolved : []
    }));
    
    return {
      title: data.title || "Untitled Story",
      synopsis: data.synopsis || "No synopsis available.",
      characters: data.characters,
      scenes,
      style,
      aspectRatio
    };
  });
};

// 2. Generate Cover Image
export const generateCoverImage = async (story: Story): Promise<string> => {
  // Ensure user has selected a key for paid services if using Pro Image
  if ((window as any).aistudio && (window as any).aistudio.openSelectKey) {
      const hasKey = await (window as any).aistudio.hasSelectedApiKey();
      if (!hasKey) {
        await (window as any).aistudio.openSelectKey();
      }
  }

  return withRetry(async () => {
    // Re-init client to get fresh key if selected via UI
    const ai = getClient();
    
    const stylePrompt = STYLE_PROMPTS[story.style];
    const prompt = `Anime Movie Cover Art. Title: "${story.title}". Style: ${stylePrompt}. Synopsis: ${story.synopsis}. High quality, detailed, 4k, cinematic composition.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3-pro-image-preview',
      contents: prompt,
      config: {
        imageConfig: {
          aspectRatio: story.aspectRatio,
          imageSize: '1K' 
        }
      }
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    
    throw new Error("Failed to generate cover image");
  });
};

// 3. Generate Video for a Scene
export const generateSceneVideo = async (story: Story, scene: Scene): Promise<string> => {
   // Ensure user has selected a key for paid services (Veo)
  if ((window as any).aistudio && (window as any).aistudio.openSelectKey) {
    const hasKey = await (window as any).aistudio.hasSelectedApiKey();
    if (!hasKey) {
      await (window as any).aistudio.openSelectKey();
    }
  }

  return withRetry(async () => {
    const ai = getClient();

    // Construct a prompt that enforces character consistency using the character descriptions
    const characterDetails = (scene.charactersInvolved || []).map(name => {
      const char = story.characters.find(c => c.name === name);
      return char ? `${char.name} (${char.visualTraits})` : name;
    }).join(", ");

    const stylePrompt = STYLE_PROMPTS[story.style];
    const fullPrompt = `
      Anime Style Video: ${stylePrompt}.
      Scene Action: ${scene.visualDescription}.
      Characters present: ${characterDetails}.
      Atmosphere: Cinematic, high quality, consistent character features.
    `.trim();

    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: fullPrompt,
      config: {
        numberOfVideos: 1,
        resolution: '1080p',
        aspectRatio: story.aspectRatio === AspectRatio.PORTRAIT ? '9:16' : '16:9' // Veo supports these two mainly
      }
    });

    // Polling for completion
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Check every 5s
      operation = await ai.operations.getVideosOperation({ operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("No video URI returned");

    // Fetch the actual video blob
    const videoResponse = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
    if (!videoResponse.ok) throw new Error(`Failed to download generated video: ${videoResponse.statusText}`);
    
    const blob = await videoResponse.blob();
    return URL.createObjectURL(blob);
  }, 2, 5000); 
};

// 4. Generate Speech (TTS)
export const generateSpeech = async (text: string): Promise<string> => {
  return withRetry(async () => {
    const ai = getClient();
    
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' }, // 'Kore' is usually a good neutral narrator
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) throw new Error("No audio data returned");

    // Decode base64 to raw PCM
    const binaryString = atob(base64Audio);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    // Convert raw PCM to WAV (simplest container for browser playback)
    const wavBytes = pcmToWav(bytes, 24000); // 24kHz is standard for this model
    const blob = new Blob([wavBytes], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
  });
};

// Helper: Convert PCM to WAV
const pcmToWav = (pcmData: Uint8Array, sampleRate: number): Uint8Array => {
    const numChannels = 1;
    const bitsPerSample = 16;
    const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
    const blockAlign = (numChannels * bitsPerSample) / 8;
    const dataSize = pcmData.length;
    const headerSize = 44;
    const wavBuffer = new Uint8Array(headerSize + dataSize);
    const view = new DataView(wavBuffer.buffer);

    // RIFF chunk
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + dataSize, true);
    writeString(view, 8, 'WAVE');

    // fmt sub-chunk
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
    view.setUint16(22, numChannels, true);
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, byteRate, true);
    view.setUint16(32, blockAlign, true);
    view.setUint16(34, bitsPerSample, true);

    // data sub-chunk
    writeString(view, 36, 'data');
    view.setUint32(40, dataSize, true);

    // Write PCM data
    wavBuffer.set(pcmData, 44);

    return wavBuffer;
};

const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
    }
};

// 5. Generate Character Image
export const generateCharacterImage = async (character: Character, style: AnimeStyle): Promise<string> => {
    if ((window as any).aistudio && (window as any).aistudio.openSelectKey) {
        const hasKey = await (window as any).aistudio.hasSelectedApiKey();
        if (!hasKey) {
          await (window as any).aistudio.openSelectKey();
        }
    }

    return withRetry(async () => {
        const ai = getClient();
        const stylePrompt = STYLE_PROMPTS[style];
        // Refined prompt for a clear Character Sheet style which is better for reference
        const prompt = `Character Design Reference Sheet. Character Name: ${character.name}. Role: ${character.role}. Art Style: ${stylePrompt}. Appearance Details: ${character.visualTraits}. Full body standing pose, front view, isolated on white background, high quality, clean lines, consistent anime character design.`;

        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-image-preview',
            contents: prompt,
            config: {
                imageConfig: {
                    aspectRatio: "3:4", // Best for character portraits
                    imageSize: '1K'
                }
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        
        throw new Error("Failed to generate character image");
    });
}