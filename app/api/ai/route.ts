import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import OpenAI from "openai";
import { z } from "zod";

const aiRequestSchema = z.object({
  type: z.enum(["summary", "improve", "tags"]),
  content: z.string().min(1),
  title: z.string().optional(),
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { type, content, title } = aiRequestSchema.parse(body);

    let prompt = "";
    let systemPrompt = "";

    switch (type) {
      case "summary":
        systemPrompt = "You are a helpful assistant that creates concise summaries of notes.";
        prompt = `Please provide a brief summary of the following note:\n\nTitle: ${title || "Untitled"}\n\nContent:\n${content}`;
        break;
      case "improve":
        systemPrompt = "You are a helpful assistant that improves note content for clarity, grammar, and readability while preserving the original meaning.";
        prompt = `Please improve the following note for clarity, grammar, and readability. Keep the original meaning and structure:\n\nTitle: ${title || "Untitled"}\n\nContent:\n${content}`;
        break;
      case "tags":
        systemPrompt = "You are a helpful assistant that generates relevant tags for notes. Return only a comma-separated list of tags (3-5 tags).";
        prompt = `Generate 3-5 relevant tags for the following note. Return only a comma-separated list:\n\nTitle: ${title || "Untitled"}\n\nContent:\n${content}`;
        break;
    }

    const completion = await openai.chat.completions.create({
      model: "gpt-3.5-turbo",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      temperature: 0.7,
      max_tokens: type === "tags" ? 50 : 500,
    });

    const result = completion.choices[0]?.message?.content || "";

    if (type === "tags") {
      const tags = result
        .split(",")
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0)
        .slice(0, 5);
      return NextResponse.json({ result: tags });
    }

    return NextResponse.json({ result });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid input", details: error.errors },
        { status: 400 }
      );
    }
    if (error instanceof OpenAI.APIError) {
      console.error("OpenAI API error:", error);
      return NextResponse.json(
        { error: "AI service error", message: error.message },
        { status: 500 }
      );
    }
    console.error("AI request error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

