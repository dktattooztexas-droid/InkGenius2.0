/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/

import { GoogleGenAI, GenerateContentResponse, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

export interface Artist {
    artistName: string;
    studioName: string;
    styleDescription: string;
    sources: { type: string; url: string; }[];
    specialties: string[];
    ratingSummary: string;
    depositAmount?: number;
    yearsExperience?: number;
    bookingStatus?: string; 
    contactInfo?: { type: string; value: string; }[];
}
type GroundingChunk = { web: { uri:string; title: string; } };

// Helper function to convert a File object to a Gemini API Part
const fileToPart = async (file: File): Promise<{ inlineData: { mimeType: string; data: string; } }> => {
    const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
    
    const arr = dataUrl.split(',');
    if (arr.length < 2) throw new Error("Invalid data URL");
    const mimeMatch = arr[0].match(/:(.*?);/);
    if (!mimeMatch || !mimeMatch[1]) throw new Error("Could not parse MIME type from data URL");
    
    const mimeType = mimeMatch[1];
    const data = arr[1];
    return { inlineData: { mimeType, data } };
};

const handleImageEditApiResponse = (
    response: GenerateContentResponse,
    context: string
): string => {
    if (response.promptFeedback?.blockReason) {
        const { blockReason, blockReasonMessage } = response.promptFeedback;
        const errorMessage = `Request was blocked. Reason: ${blockReason}. ${blockReasonMessage || ''}`;
        console.error(errorMessage, { response });
        throw new Error(errorMessage);
    }

    const imagePartFromResponse = response.candidates?.[0]?.content?.parts?.find(part => part.inlineData);

    if (imagePartFromResponse?.inlineData) {
        const { mimeType, data } = imagePartFromResponse.inlineData;
        console.log(`Received image data (${mimeType}) for ${context}`);
        return `data:${mimeType};base64,${data}`;
    }

    const finishReason = response.candidates?.[0]?.finishReason;
    if (finishReason && finishReason !== 'STOP') {
        const errorMessage = `Image generation for ${context} stopped unexpectedly. Reason: ${finishReason}. This often relates to safety settings.`;
        console.error(errorMessage, { response });
        throw new Error(errorMessage);
    }
    
    const textFeedback = response.text?.trim();
    const errorMessage = `The AI model did not return an image for the ${context}. ` + 
        (textFeedback ? `Feedback: "${textFeedback}"` : 'No additional feedback was provided.');
    console.error(errorMessage, { response });
    throw new Error(errorMessage);
};

export const generateTattooDesign = async (prompt: string): Promise<string[]> => {
    console.log(`Generating tattoo designs for prompt: "${prompt}"`);
    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt: `A clean, high-contrast, black and white tattoo design of: ${prompt}. The design should be suitable for a tattoo, with clear lines, on a plain white background.`,
            config: {
                numberOfImages: 4,
                outputMimeType: 'image/png',
                aspectRatio: '1:1',
            },
        });
        
        if (!response.generatedImages || response.generatedImages.length === 0) {
            throw new Error('The AI did not return any images.');
        }

        return response.generatedImages.map(img => {
            const base64ImageBytes: string = img.image.imageBytes;
            const mimeType = img.image.mimeType;
            return `data:${mimeType};base64,${base64ImageBytes}`;
        });

    } catch (error) {
        console.error('Error generating tattoo designs:', error);
        if (error instanceof Error) {
            throw new Error(`Failed to generate tattoo designs. ${error.message}`);
        }
        throw new Error('An unknown error occurred while generating tattoo designs.');
    }
};

export const performVirtualTryOn = async (userImage: File, compositeImage: File, bodyPart: string): Promise<string> => {
    console.log(`Performing virtual try-on on a ${bodyPart}`);
    const userImagePart = await fileToPart(userImage);
    const compositeImagePart = await fileToPart(compositeImage);

    const prompt = `
        You are a virtual tattoo artist. Your task is to realistically apply a tattoo onto the user's photo.
        - You have been given two images: 1. The original user photo. 2. A composite image showing the exact desired placement, scale, and rotation of the tattoo design on the user's photo.
        - The user wants the tattoo on their ${bodyPart}.
        - Using the composite image as a precise visual guide, place the tattoo design seamlessly onto the skin in the original photo. The tattoo should wrap naturally around the contours of the body.
        - Analyze the user's photo to understand the lighting, shadows, and skin texture. Match these elements to make the tattoo look real, not like a sticker.
        - Do not change the user's photo in any other way. Only add the tattoo according to the guide.
        - The final output must be only the edited user photo with the tattoo applied.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: {
            parts: [
                userImagePart,
                compositeImagePart,
                { text: prompt },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });

    return handleImageEditApiResponse(response, 'virtual try-on');
};

export const applyImageAdjustment = async (image: File, prompt: string): Promise<string> => {
    console.log(`Applying image adjustment with prompt: "${prompt}"`);
    const imagePart = await fileToPart(image);

    const fullPrompt = `
        You are a professional photo editor. Apply the following adjustment to the image: "${prompt}".
        - The adjustment should look realistic and high-quality.
        - Do not add any text or watermarks to the image.
        - The final output must be only the edited image.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: {
            parts: [
                imagePart,
                { text: fullPrompt },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    return handleImageEditApiResponse(response, 'image adjustment');
};

export const removeImageBackground = async (image: File): Promise<string> => {
    console.log(`Removing background from image: "${image.name}"`);
    const imagePart = await fileToPart(image);

    const prompt = `
        You are an expert photo editor. Your task is to perfectly isolate the main human subject in the foreground of this image.
        - Remove the entire background and replace it with a transparent one.
        - The output must be a PNG file with a transparent background containing only the main subject.
        - Do not crop, resize, or alter the subject in any other way.
        - The final output must be only the edited image.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image-preview',
        contents: {
            parts: [
                imagePart,
                { text: prompt },
            ],
        },
        config: {
            responseModalities: [Modality.IMAGE, Modality.TEXT],
        },
    });
    
    return handleImageEditApiResponse(response, 'background removal');
};

export const findTattooArtists = async (location: string, styles: string[], radius: number, excludeArtists: string[] = []): Promise<{ artists: Artist[], citations: GroundingChunk[] }> => {
    console.log(`Finding tattoo artists within ${radius} miles of "${location}" for styles: "${styles.join(', ')}"`);

    const styleQuery = styles.length > 0
        ? `I am looking for an artist who specializes in one or more of the following styles: "${styles.join(', ')}". Please find artists who are experts in these specific areas.`
        : "I am open to various styles, but please prioritize artists with high ratings and detailed portfolios.";
    
    const exclusionQuery = excludeArtists.length > 0 
        ? `This is a follow-up request to a previous search for the same criteria. The user wants to see *more* artists. It is absolutely critical that you provide a completely new list. Do NOT include any of the following artists, as the user has already seen them: ${excludeArtists.join(', ')}. Find different artists.`
        : '';

    const prompt = `
        You are an expert tattoo artist scout. Your goal is to find real, professional tattoo artists in a specific location that match a client's desired tattoo style. You must use Google Search to find up-to-date information.

        **Search Criteria:**
        - **Location:** Within a ${radius}-mile radius of ${location}.
        - **Styles:** ${styleQuery}
        - **Exclusions:** ${exclusionQuery}

        **Your Process:**
        1.  **Initial Discovery:** Perform a broad search to identify up to 8 potential artists matching the criteria.
        2.  **Deep Dive & Enrichment:** For each artist you identify, perform a **follow-up, more detailed Google Search** using their name and studio. Your goal is to find their official portfolio, studio website, and other social media to find any missing details. **Synthesize information from all sources** you find to create the most complete profile possible.

        For each artist, provide the following information in a single JSON object:
        - \`artistName\`: Their full name.
        - \`studioName\`: The name of their studio.
        - \`styleDescription\`: A brief (1-2 sentence) description of their artistic style and how it relates to the requested styles.
        - \`sources\`: A list of all available online sources (e.g., portfolio website, Instagram, studio page) as a JSON array of objects. Each object must have a "type" (e.g., "Portfolio", "Instagram") and a "url".
        - \`specialties\`: A list of their main specialties as an array of strings (e.g., ["Fine Line", "Realism", "Blackwork"]).
        - \`ratingSummary\`: A one-sentence summary of their online reviews or reputation (e.g., "Praised for their gentle hand and collaborative design process.").
        - \`depositAmount\`: Their typical booking deposit amount as a number (e.g., 100, 150, 0 if none). Use null if not found.
        - \`yearsExperience\`: Their approximate years of professional experience as a number (e.g., 5, 10). Use null if not found.
        - \`bookingStatus\`: Their current booking status as a short string (e.g., "Books Open", "Books Closed", "Waitlist Open"). Use null if not found.
        - \`contactInfo\`: A list of direct contact methods (e.g., professional email, booking form URL) as a JSON array of objects. Each object must have a "type" and a "value". Use an empty array if not found.

        Your response MUST be a valid JSON array of objects, and nothing else. Do not add any commentary before or after the JSON. Do not wrap the JSON in markdown backticks.
        If you cannot find sufficient information for an artist, do not include them in the list.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }],
            },
        });

        const citations = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.filter(c => c.web) as GroundingChunk[] || [];

        let textResponse = response.text.trim();
        let jsonString = '';
        
        const markdownMatch = textResponse.match(/```(json)?\s*([\s\S]*?)\s*```/);
        if (markdownMatch && markdownMatch[2]) {
            jsonString = markdownMatch[2];
        } else {
            const startIndex = textResponse.indexOf('[');
            const endIndex = textResponse.lastIndexOf(']');
            if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
                jsonString = textResponse.substring(startIndex, endIndex + 1);
            } else {
                jsonString = textResponse;
            }
        }

        const artists: Artist[] = JSON.parse(jsonString);
        return { artists, citations };

    } catch (error) {
        console.error('Error finding tattoo artists:', error);
        if (error instanceof SyntaxError) {
            throw new Error('The AI returned data in an unexpected format. Please try again.');
        }
        throw new Error('Could not complete search. Please check your internet connection or try again later.');
    }
};

const isUrl = (str: string) => {
    try {
        if (str.includes('.') && !str.includes(' ')) {
            const url = new URL(str.startsWith('http') ? str : `https://${str}`);
            return url.hostname.includes('.');
        }
        new URL(str);
        return true;
    } catch (_) {
        return false;
    }
};

const formatHandleToUrl = (handle: string): string => {
    let cleanHandle = handle.trim().replace(/^@/, '');
    
    if (isUrl(cleanHandle)) {
        return cleanHandle.startsWith('http') ? cleanHandle : `https://${cleanHandle}`;
    }
    
    return `https://www.instagram.com/${cleanHandle}/`;
};

export const findArtistByUrlOrHandle = async (query: string): Promise<{ artist: Artist, citations: GroundingChunk[] }> => {
    console.log(`Finding artist from query: "${query}"`);

    const targetUrl = formatHandleToUrl(query);
    console.log(`Formatted to URL: "${targetUrl}"`);

    const prompt = `
        You are an expert data extractor specializing in tattoo artists. Your goal is to find and extract detailed information about a single tattoo artist from a provided social media URL or handle. Your work is critical and must be thorough.

        **The user has provided this URL or handle: ${targetUrl}**

        **Your Process:**
        1.  **Analyze Primary Source:** Thoroughly examine the content at the provided URL. Extract any available information to get a starting point (artist name, studio, etc.).
        2.  **Conduct Comprehensive Web Search:** This is the most important step. Use the artist's name and any other clues (like studio name) from the primary source to perform a **new, comprehensive Google Search.** Your goal is to build a complete profile by synthesizing information from multiple sources. Do not stop at the first result. Look for their official portfolio, studio website, other social media profiles, and interviews or articles to find any missing pieces of information.

        **Extraction Guidelines & Priorities:**
        *   **Be extremely resilient.** Information will not always be clearly labeled. You must find data even if it's in an image, a post caption, or an "About Me" page.
        *   **Priority 1 - Core Identity:** Find the \`artistName\` and \`studioName\`. This is essential.
        *   **Priority 2 - Specialties & Style:** If \`specialties\` are not explicitly listed in a bio, you MUST infer them by analyzing the visual style of the tattoos in their portfolio images. Describe their overall style in \`styleDescription\`.
        *   **Priority 3 - Booking & Contact:** The \`bookingStatus\` is crucial. Look for keywords like "Books Open/Closed", "Waitlist", "Inquiries", "DM for booking" in the bio, recent posts, or story highlights. For \`contactInfo\`, prioritize finding a professional email address or a direct link to a booking form.
        *   **Priority 4 - Experience & Reputation:** Find their \`yearsExperience\` and summarize their online reputation in \`ratingSummary\`.

        **Output Format:**
        The entire response MUST be a single, valid JSON object and nothing else. Do not add any commentary or markdown. The JSON object must contain these exact keys: "artistName", "studioName", "styleDescription", "sources", "specialties", "ratingSummary", "depositAmount", "yearsExperience", "bookingStatus", "contactInfo". Fill in all values based on your research. Use null for values that absolutely cannot be found after a thorough search.

        If, after a thorough web search, you cannot confidently identify a professional tattoo artist, return a JSON object with an "error" key, like {"error": "No artist profile was found. Please check the URL/handle and try again."}.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                tools: [{ googleSearch: {} }],
            },
        });

        const citations = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.filter(c => c.web) as GroundingChunk[] || [];
        let textResponse = response.text.trim();
        let jsonString = '';

        const markdownMatch = textResponse.match(/```(json)?\s*([\s\S]*?)\s*```/);
        if (markdownMatch && markdownMatch[2]) {
            jsonString = markdownMatch[2];
        } else {
            const startIndex = textResponse.indexOf('{');
            const endIndex = textResponse.lastIndexOf('}');
            if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
                jsonString = textResponse.substring(startIndex, endIndex + 1);
            } else {
                jsonString = textResponse;
            }
        }
        
        const artist: Artist & { error?: string } = JSON.parse(jsonString);
        
        if (artist.error) {
            throw new Error(artist.error);
        }

        if (artist.sources && !artist.sources.some(s => s.url === targetUrl)) {
            let type = 'Website';
            if (targetUrl.includes('instagram.com')) type = 'Instagram';
            if (targetUrl.includes('facebook.com')) type = 'Facebook';
            artist.sources.unshift({ type, url: targetUrl });
        } else if (!artist.sources) {
            let type = 'Website';
            if (targetUrl.includes('instagram.com')) type = 'Instagram';
            if (targetUrl.includes('facebook.com')) type = 'Facebook';
            artist.sources = [{ type, url: targetUrl }];
        }
        
        return { artist, citations };

    } catch (error) {
        console.error('Error finding artist by URL/handle:', error);
        if (error instanceof SyntaxError) {
            throw new Error('The AI returned data in an unexpected format. Please try again.');
        }

        if (error instanceof Error) {
            if (error.message.includes('No artist profile was found')) {
                throw error;
            }
            throw new Error('Could not complete search. Please check your internet connection or try again later.');
        }
        
        throw new Error('An unknown error occurred while finding the artist.');
    }
};

export const findArtistByImage = async (image: File): Promise<{ artist: Artist, citations: GroundingChunk[] }> => {
    console.log(`Finding artist from image: "${image.name}"`);

    const imagePart = await fileToPart(image);

    const prompt = `
        You are an expert data extractor and scout for tattoo artists. Your goal is to analyze the provided screenshot to identify an artist and then find comprehensive information about them online. Your work is critical and must be thorough.

        **Your Process:**
        1.  **Identify from Image:** First, carefully analyze the provided screenshot. Use Optical Character Recognition (OCR) to extract the artist's name and any social media handle (e.g., @artistname) or website URL visible. This is your starting point.
        2.  **Conduct Comprehensive Web Search:** This is the most important step. Use the identified name/handle to perform a **new, comprehensive Google Search.** Your goal is to build a complete profile by synthesizing information from multiple sources. Do not stop at the first result. Look for their official portfolio, studio website, other social media profiles, and interviews or articles to find any missing pieces of information.
        3.  **Extract & Format:** Compile all found information into a single, valid JSON object.

        **Extraction Guidelines & Priorities:**
        *   **Be extremely resilient.** Information will not always be clearly labeled. Find data even if it's in a post caption or an "About Me" page on a website you find.
        *   **Priority 1 - Core Identity:** Find the \`artistName\` and \`studioName\`. This is essential.
        *   **Priority 2 - Specialties & Style:** If \`specialties\` are not explicitly listed in a bio, you MUST infer them by analyzing the visual style of the tattoos in their portfolio images. Describe their overall style in \`styleDescription\`.
        *   **Priority 3 - Booking & Contact:** The \`bookingStatus\` is crucial. Look for keywords like "Books Open/Closed", "Waitlist", "Inquiries", "DM for booking". Prioritize finding a professional email address or a direct link to a booking form.
        *   **Priority 4 - Experience & Reputation:** Find their \`yearsExperience\` and summarize their online reputation in \`ratingSummary\`.

        **Output Format:**
        The entire response MUST be this JSON object and nothing else. Do not add commentary or markdown. The JSON object must contain these exact keys: "artistName", "studioName", "styleDescription", "sources", "specialties", "ratingSummary", "depositAmount", "yearsExperience", "bookingStatus", "contactInfo". Fill in all values based on your research. Use null for values that absolutely cannot be found after a thorough search.

        If, after a thorough web search, you cannot confidently identify a professional tattoo artist, return a JSON object with an "error" key, like {"error": "Could not identify a tattoo artist from the provided image."}.
    `;

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: {
                parts: [
                    imagePart,
                    { text: prompt },
                ]
            },
            config: {
                tools: [{ googleSearch: {} }],
            },
        });

        const citations = response.candidates?.[0]?.groundingMetadata?.groundingChunks?.filter(c => c.web) as GroundingChunk[] || [];
        let textResponse = response.text.trim();
        let jsonString = '';

        const markdownMatch = textResponse.match(/```(json)?\s*([\s\S]*?)\s*```/);
        if (markdownMatch && markdownMatch[2]) {
            jsonString = markdownMatch[2];
        } else {
            const startIndex = textResponse.indexOf('{');
            const endIndex = textResponse.lastIndexOf('}');
            if (startIndex !== -1 && endIndex !== -1 && endIndex > startIndex) {
                jsonString = textResponse.substring(startIndex, endIndex + 1);
            } else {
                jsonString = textResponse;
            }
        }
        
        const artist: Artist & { error?: string } = JSON.parse(jsonString);
        
        if (artist.error) {
            throw new Error(artist.error);
        }
        
        return { artist, citations };

    } catch (error) {
        console.error('Error finding artist by image:', error);
        if (error instanceof SyntaxError) {
            throw new Error('The AI returned data in an unexpected format. Please try again.');
        }

        if (error instanceof Error) {
            if (error.message.includes('Could not identify a tattoo artist from the provided image')) {
                throw error;
            }
            throw new Error('Could not complete search. Please check your internet connection or try again later.');
        }
        
        throw new Error('An unknown error occurred while finding the artist from the image.');
    }
};

export const generateInquiryMessage = async (artistName: string, tattooPrompt: string): Promise<string> => {
    console.log(`Generating inquiry message for ${artistName}`);
    const prompt = `
        You are a helpful assistant. Your task is to write a polite and professional inquiry message from a potential client to a tattoo artist.

        The client used an app called InkGenius to create a tattoo concept.
        The artist's name is: ${artistName}
        The original concept was described as: "${tattooPrompt}"

        The message should:
        1. Start with a polite greeting to the artist by name.
        2. Mention that the client found them and is impressed with their work.
        3. Explain that they used an app to generate a tattoo concept based on their idea.
        4. State that they are interested in booking a consultation to discuss bringing the design to life.
        5. Mention that they have attached images of the concept and a virtual try-on for reference.
        6. End with a polite closing.

        The tone should be respectful, concise, and clear. Do not include any placeholder brackets like "[Your Name]".
        The final output should be only the text of the message, with no extra commentary or introduction.
    `;
    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
        return response.text.trim();
    } catch (error) {
         console.error('Error generating inquiry message:', error);
        if (error instanceof Error) {
            throw new Error(`Failed to generate inquiry message. ${error.message}`);
        }
        throw new Error('An unknown error occurred while generating the inquiry message.');
    }
};
