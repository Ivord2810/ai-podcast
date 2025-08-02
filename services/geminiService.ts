
import { GoogleGenAI, Type } from "@google/genai";
import { PodcastData } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const podcastSchema = {
    type: Type.OBJECT,
    properties: {
        title: {
            type: Type.STRING,
            description: "A creative and catchy title for the podcast episode.",
        },
        summary: {
            type: Type.STRING,
            description: "A brief, one-paragraph summary of the podcast episode's content.",
        },
        host_persona: {
            type: Type.STRING,
            description: "A brief description of the Host's personality and role (e.g., 'Curious and inquisitive')."
        },
        guest_persona: {
            type: Type.STRING,
            description: "A brief description of the Guest's personality and expertise (e.g., 'A leading expert in the field')."
        },
        script: {
            type: Type.ARRAY,
            description: "The full podcast script, as an array of dialogue lines.",
            items: {
                type: Type.OBJECT,
                properties: {
                    speaker: {
                        type: Type.STRING,
                        description: "The name of the speaker, either 'Host' or 'Guest'.",
                    },
                    dialogue: {
                        type: Type.STRING,
                        description: "The line of dialogue for the speaker. This should be a substantial portion of text.",
                    },
                },
                required: ["speaker", "dialogue"],
            },
        },
    },
    required: ["title", "summary", "host_persona", "guest_persona", "script"],
};


export const generatePodcastScript = async (topic: string): Promise<PodcastData> => {
    const prompt = `You are an expert podcast script generator. Your task is to create a complete, immersive, two-person podcast script on the topic of "${topic}". The podcast should be approximately 30 minutes long, which is about 4500 words.

The podcast features two distinct personas:
1.  **Host:** Curious, engaging, and guides the conversation for the listener.
2.  **Guest:** An expert on the topic, providing deep insights and interesting facts.

Please generate the following:
- A creative and catchy title for the podcast episode.
- A one-paragraph summary of the episode's content.
- A brief description of the Host's persona.
- A brief description of the Guest's persona.
- The full script, with clear speaker labels ('Host' and 'Guest'). The script should flow naturally with an introduction, a deep dive into the topic with multiple points, and a concluding summary. Ensure the dialogue is conversational, substantial, and engaging.

Structure your entire response as a single JSON object that strictly adheres to the provided schema. The script array should contain a large number of conversational turns to fill a 30-minute runtime.`;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: podcastSchema,
                temperature: 0.7,
            },
        });
        
        const jsonText = response.text.trim();
        const podcastData: PodcastData = JSON.parse(jsonText);

        // Basic validation
        if (!podcastData.title || !podcastData.script || podcastData.script.length === 0) {
            throw new Error("Generated content is incomplete or invalid.");
        }
        
        return podcastData;

    } catch (error) {
        console.error("Error generating podcast script:", error);
        if (error instanceof Error) {
            throw new Error(`Gemini API Error: ${error.message}`);
        }
        throw new Error("An unknown error occurred while generating the podcast script.");
    }
};
