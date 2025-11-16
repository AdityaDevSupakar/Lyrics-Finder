

import { GoogleGenAI, GenerateContentResponse, Type } from "@google/genai";
import { SongDetails, Source } from '../types';

const API_KEY_ERROR_MESSAGE = `A valid API key is required, but it is not working or is invalid.`;
const getApiKey = (): string => {
    const apiKey = process.env.API_KEY;
    // This more robust check catches undefined, empty strings, placeholder text, and keys that are too short.
    // This ensures our helpful error message is shown instead of a generic one from the API server.
    if (!apiKey || apiKey.length < 30 || apiKey.includes("YOUR_GEMINI_API_KEY")) {
        throw new Error(API_KEY_ERROR_MESSAGE);
    }
    return apiKey;
};

export const getSongLyrics = async (songTitle: string, targetLanguage: string): Promise<{ details: SongDetails, sources: Source[] }> => {
    
    const apiKey = getApiKey();
    const ai = new GoogleGenAI({ apiKey });

    try {
        const prompt = `
            You are a music expert. Your task is to find detailed information and lyrics for a song using Google Search and provide a translated version of the lyrics.
            
            Song to search for: "${songTitle}"
            Language for translation: "${targetLanguage}"

            Please provide the following details in a single, valid JSON object:
            1.  **songName**: The official song name.
            2.  **filmName**: The film or album name. If not applicable, return 'N/A'.
            3.  **filmReleaseYear**: The release year of the film or album. If not applicable, return 'N/A'.
            4.  **singers**: An array of objects. Each object should have a \`name\` (string) and an \`imageUrl\` (string, a direct link to a photo).
            5.  **composer**: An object with a \`name\` (string) and an \`imageUrl\` (string, a direct link to a photo).
            6.  **lyricist**: An object with a \`name\` (string) and an \`imageUrl\` (string, a direct link to a photo).
            7.  **originalLanguage**: The original language of the lyrics (e.g., 'English', 'Hindi').
            8.  **originalLyrics**: The full lyrics of the song in its original language.
            9.  **translatedLyrics**: The full lyrics of the song translated into ${targetLanguage}.
            10. **youtubeVideoId**: Find the official music video or a high-quality audio version on YouTube and provide **only the 11-character video ID** from the URL. For example, if the URL is "https://www.youtube.com/watch?v=dQw4w9WgXcQ", the ID is "dQw4w9WgXcQ". If no suitable video can be found, return 'N/A'.
            11. **albumArtUrl**: A publicly accessible URL to the album art image. If not available, return 'N/A'.
            12. **maleActor**: An object with a \`name\` (string) and an \`imageUrl\` (string, a direct link to a photo).
            13. **femaleActor**: An object with a \`name\` (string) and an \`imageUrl\` (string, a direct link to a photo).

            **IMPORTANT INSTRUCTIONS:**
            - Your entire response MUST be a single, valid JSON object.
            - Do not include any text, markdown, or any characters outside of this JSON object.
            - For people (singers, actors, composer, lyricist), if a name or image URL cannot be found, use "N/A" as the value for that string field.
            - If an entire object like 'maleActor', 'composer', or 'lyricist' is not applicable, set its value to \`{ "name": "N/A", "imageUrl": "N/A" }\`.
            - For arrays like 'singers', if not applicable, return an empty array \`[]\`.
        `;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                tools: [{googleSearch: {}}],
                temperature: 0.1,
                // By disabling thinking, we prioritize speed for this information retrieval task.
                // This can significantly reduce latency for the gemini-2.5-flash model.
                thinkingConfig: { thinkingBudget: 0 },
            },
        });

        const rawResponseText = response.text;

        // The model can sometimes return the JSON object wrapped in markdown fences (```json ... ```)
        // or with other leading/trailing text. We need to reliably extract just the JSON object string.
        let jsonText = '';
        const markdownMatch = rawResponseText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);

        if (markdownMatch && markdownMatch[1]) {
            jsonText = markdownMatch[1];
        } else {
            // Fallback for responses that are not in a markdown block
            const startIndex = rawResponseText.indexOf('{');
            const endIndex = rawResponseText.lastIndexOf('}');

            if (startIndex === -1 || endIndex === -1 || endIndex < startIndex) {
                console.error("Could not find a valid JSON object in the response:", rawResponseText);
                throw new Error("Failed to find a valid JSON object in the model's response. The format was unexpected.");
            }
            jsonText = rawResponseText.substring(startIndex, endIndex + 1);
        }

        const parsedData: SongDetails = JSON.parse(jsonText);

        const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        const sources: Source[] = groundingChunks
            .map((chunk: any) => chunk.web ? { uri: chunk.web.uri, title: chunk.web.title } : null)
            // FIX: The filter predicate must return a boolean. Changed `source.uri` to `!!source.uri` to explicitly cast the string to a boolean and prevent a type error.
            .filter((source: Source | null): source is Source => source !== null && !!source.uri);


        return { details: parsedData, sources };

    } catch (error) {
        console.error("Error fetching song details from given API:", error);
        if (error instanceof SyntaxError) {
            throw new Error("Failed to process the song details. The model returned an invalid format that could not be parsed as JSON.");
        }
        // Re-throw other errors, including our API key error, to be displayed in the UI.
        throw error;
    }
};

export const getSimilarSongs = async (songName: string, singerName: string): Promise<string[]> => {
    const apiKey = getApiKey();
    const ai = new GoogleGenAI({ apiKey });

    try {
        const prompt = `
            You are a music recommendation expert.
            Based on the song "${songName}" by "${singerName}", provide a list of 5-10 song suggestions.
            The list should include:
            1. Other popular songs by "${singerName}".
            2. Songs that are musically or thematically similar to "${songName}" by other artists.

            Your response must follow the provided JSON schema.
        `;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                temperature: 0.5,
                thinkingConfig: { thinkingBudget: 0 },
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        suggestions: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.STRING,
                                description: "A song suggestion in the format 'Song Title by Artist Name'."
                            }
                        }
                    },
                    required: ['suggestions']
                }
            },
        });
        
        const jsonText = response.text.trim();
        if (!jsonText) {
            console.warn("Received empty JSON response for similar songs.");
            return [];
        }
        const parsedData: { suggestions: string[] } = JSON.parse(jsonText);

        return parsedData.suggestions || [];

    } catch (error) {
        console.error("Error fetching similar songs from the given API:", error);
        return []; // Return empty array on error to not break the main flow.
    }
};

export const getAlbumSongs = async (filmName: string): Promise<string[]> => {
    const apiKey = getApiKey();
    const ai = new GoogleGenAI({ apiKey });

    try {
        const prompt = `
            You are a music and film database.
            List other popular songs from the film or album titled "${filmName}".
            Do not include the song credits (e.g., "by Artist"). Just the song titles.
            Your response must follow the provided JSON schema.
        `;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                temperature: 0.2,
                thinkingConfig: { thinkingBudget: 0 },
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        songs: {
                            type: Type.ARRAY,
                            items: {
                                type: Type.STRING,
                                description: "The title of a song."
                            }
                        }
                    },
                    required: ['songs']
                }
            },
        });
        
        const jsonText = response.text.trim();
        if (!jsonText) {
            console.warn("Received empty JSON response for album songs.");
            return [];
        }
        const parsedData: { songs: string[] } = JSON.parse(jsonText);

        return parsedData.songs || [];

    } catch (error) {
        console.error("Try again because, Error fetching album songs from given API:", error);
        return []; // Return empty array on error to not break the main flow.
    }
};
