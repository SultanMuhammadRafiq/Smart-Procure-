import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createServerSupabaseClient();
  if (supabase) {
    const { data, error } = await supabase.auth.getUser();
    if (error && error.name !== "AuthSessionMissingError") {
      console.error("AI route session verification failed:", error.message);
      return NextResponse.json({ message: "Unable to verify the current session.", demo: false }, { status: 401 });
    }
    if (!data.user) {
      return NextResponse.json({ message: "Sign in to use the procurement assistant.", demo: false }, { status: 401 });
    }
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  let message = "";
  let context = "";

  try {
    const body = await request.json();
    message = typeof body.message === "string" ? body.message : "";
    context = typeof body.context === "string" ? body.context : "";
  } catch {
    return NextResponse.json({ message: "Please provide valid JSON.", demo: false }, { status: 400 });
  }

  if (!apiKey) {
    return NextResponse.json({
      message: "Demo mode: connect OPENROUTER_API_KEY to enable live AI recommendations.",
      demo: true,
    });
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
      "X-Title": "SmartProcure",
    },
    body: JSON.stringify({
      model: process.env.OPENROUTER_MODEL ?? "openai/gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "You are a procurement analysis assistant. Analyze sourcing decisions, identify risks, and provide recommendations. Never approve a transaction or present an AI recommendation as authorization.",
        },
        { role: "user", content: `${context ?? ""}\n\nUser request: ${message}` },
      ],
      temperature: 0.2,
    }),
  });

  if (!response.ok) {
    return NextResponse.json(
      { message: "OpenRouter request failed.", demo: false },
      { status: response.status },
    );
  }

  const data = await response.json();
  return NextResponse.json({ message: data.choices?.[0]?.message?.content ?? "No response returned." });
}
