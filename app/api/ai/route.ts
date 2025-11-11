import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { z } from "zod";

const aiRequestSchema = z.object({
  type: z.enum(["summary", "improve", "tags"]),
  content: z.string().min(1),
  title: z.string().optional(),
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.GOOGLE_GEMINI_API_KEY) {
      console.error("Google Gemini API key is not configured");
      return NextResponse.json(
        { error: "Google Gemini API key not configured. Please set GOOGLE_GEMINI_API_KEY in your environment variables." },
        { status: 500 }
      );
    }

    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GEMINI_API_KEY);

    const body = await request.json();
    const { type, content, title } = aiRequestSchema.parse(body);

    // Validate content length
    if (content.length > 10000) {
      return NextResponse.json(
        { error: "Content is too long. Maximum 10,000 characters allowed." },
        { status: 400 }
      );
    }

    let prompt = "";

    switch (type) {
      case "summary":
        prompt = `You are a helpful assistant that creates concise summaries of notes. Please provide a brief summary of the following note:\n\nTitle: ${title || "Untitled"}\n\nContent:\n${content}`;
        break;
      case "improve":
        prompt = `You are a helpful assistant that improves note content for clarity, grammar, and readability while preserving the original meaning. Please improve the following note for clarity, grammar, and readability. Keep the original meaning and structure:\n\nTitle: ${title || "Untitled"}\n\nContent:\n${content}`;
        break;
      case "tags":
        prompt = `You are a helpful assistant that generates relevant tags for notes. Generate 3-5 relevant tags for the following note. Return ONLY a comma-separated list of tags (no other text):\n\nTitle: ${title || "Untitled"}\n\nContent:\n${content}`;
        break;
    }

    // The issue is that MakerSuite API keys might use v1 API instead of v1beta
    // Let's try using the REST API directly with v1 endpoint
    let result: any = null;
    let lastError: Error | null = null;
    let usedModel = "";

    // Try using REST API directly with v1 endpoint (MakerSuite keys often use v1)
    const apiKey = process.env.GOOGLE_GEMINI_API_KEY;
    const modelNames = [
      "gemini-pro",
      "gemini-1.5-pro",
      "gemini-1.5-flash",
    ];

    // First try SDK approach
    for (const modelName of modelNames) {
      try {
        console.log(`Trying SDK with model: ${modelName}`);
        const model = genAI.getGenerativeModel({ model: modelName });
        result = await model.generateContent(prompt);
        usedModel = modelName;
        console.log(`Successfully used SDK model: ${modelName}`);
        break;
      } catch (error: any) {
        console.log(`SDK Model ${modelName} failed:`, error.message);
        lastError = error;
        continue;
      }
    }

    // If SDK failed, try REST API directly with v1 endpoint
    if (!result) {
      console.log("SDK failed, trying REST API with v1 endpoint...");
      for (const modelName of modelNames) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1/models/${modelName}:generateContent?key=${apiKey}`;
          console.log(`Trying REST API with model: ${modelName}`);
          
          const response = await fetch(url, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              contents: [{
                parts: [{
                  text: prompt
                }]
              }]
            }),
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`REST API error: ${response.status} - ${errorText}`);
          }

          const data = await response.json();
          if (data.candidates && data.candidates[0] && data.candidates[0].content) {
            const text = data.candidates[0].content.parts[0].text;
            usedModel = modelName;
            console.log(`Successfully used REST API model: ${modelName}`);
            // Create a mock result object to match SDK format
            result = {
              response: {
                text: () => text
              }
            };
            break;
          }
        } catch (error: any) {
          console.log(`REST API Model ${modelName} failed:`, error.message);
          lastError = error;
          continue;
        }
      }
    }

    if (!result) {
      // All models failed
      const errorMsg = lastError?.message || "All model attempts failed";
      console.error("All Google Gemini models failed:", errorMsg);
      
      let errorMessage = "Google Gemini API error. ";
      if (errorMsg.includes("404") || errorMsg.includes("not found")) {
        errorMessage += "The models are not available with your API key. Please ensure:\n1. The Gemini API is enabled in Google Cloud Console\n2. Your API key has the correct permissions\n3. Try getting a new API key from https://makersuite.google.com/app/apikey";
      } else if (errorMsg.includes("API_KEY_INVALID") || errorMsg.includes("401")) {
        errorMessage += "Invalid API key. Please check your GOOGLE_GEMINI_API_KEY.";
      } else {
        errorMessage += errorMsg;
      }
      
      return NextResponse.json(
        { 
          error: "AI service error", 
          message: errorMessage,
          details: errorMsg
        },
        { status: 500 }
      );
    }

    // Handle both SDK and REST API response formats
    let text: string;
    if (result.response && typeof result.response.text === 'function') {
      // SDK format
      text = result.response.text();
    } else if (typeof result === 'string') {
      // Direct text (shouldn't happen but just in case)
      text = result;
    } else {
      throw new Error("Unexpected response format");
    }

    if (!text) {
      console.error("Google Gemini returned empty result");
      return NextResponse.json(
        { error: "AI service returned an empty response. Please try again." },
        { status: 500 }
      );
    }

    if (type === "tags") {
      // Parse tags from the response
      const tags = text
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0)
        .slice(0, 5);
      return NextResponse.json({ result: tags });
    }

    return NextResponse.json({ result: text });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    
    console.error("Google Gemini API error:", error);
    
    // Handle Google Gemini API errors
    if (error instanceof Error) {
      let errorMessage = error.message || "Failed to connect to Google Gemini API";
      
      // Check for common Gemini API errors
      if (error.message.includes("API_KEY_INVALID") || error.message.includes("401")) {
        errorMessage = "Invalid Google Gemini API key. Please check your API key in the environment variables.";
      } else if (error.message.includes("404") || error.message.includes("not found")) {
        errorMessage = "Google Gemini model not found. Please ensure the Gemini API is enabled in Google Cloud Console and your API key has the correct permissions.";
      } else if (error.message.includes("429") || error.message.includes("RESOURCE_EXHAUSTED")) {
        errorMessage = "Google Gemini API rate limit exceeded. Please try again later.";
      } else if (error.message.includes("500") || error.message.includes("INTERNAL")) {
        errorMessage = "Google Gemini API server error. Please try again later.";
      } else if (error.message.includes("QUOTA")) {
        errorMessage = "Google Gemini API quota exceeded. Please check your account billing.";
      }
      
      return NextResponse.json(
        { 
          error: "AI service error", 
          message: errorMessage,
          details: error.message
        },
        { status: 500 }
      );
    }
    
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { error: "Internal server error", message: errorMessage },
      { status: 500 }
    );
  }
}
