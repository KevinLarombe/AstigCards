import { NextRequest, NextResponse } from "next/server";
import { getCards, createCard } from "@/lib/db";

export async function GET() {
  try {
    const cards = await getCards();
    return NextResponse.json({ success: true, count: cards.length, data: cards });
  } catch (error) {
    console.error("GET /api/cards failed", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    let body;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Malformed JSON payload" },
        { status: 400 }
      );
    }

    const { front, back, category, difficulty } = body;

    // Strict validation
    if (!front || typeof front !== 'string' || front.trim() === '') {
      return NextResponse.json(
        { success: false, error: "Front text (Question) is required and must be a valid string." },
        { status: 400 }
      );
    }

    if (!back || typeof back !== 'string' || back.trim() === '') {
      return NextResponse.json(
        { success: false, error: "Back text (Answer) is required and must be a valid string." },
        { status: 400 }
      );
    }

    if (!category || typeof category !== 'string' || category.trim() === '') {
      return NextResponse.json(
        { success: false, error: "Category is required and must be a valid string." },
        { status: 400 }
      );
    }

    const validDifficulties = ['Easy', 'Medium', 'Hard'];
    if (!difficulty || !validDifficulties.includes(difficulty)) {
      return NextResponse.json(
        { success: false, error: "Difficulty must be one of: 'Easy', 'Medium', 'Hard'." },
        { status: 400 }
      );
    }

    const newCard = await createCard({
      front: front.trim(),
      back: back.trim(),
      category: category.trim(),
      difficulty: difficulty as 'Easy' | 'Medium' | 'Hard'
    });

    return NextResponse.json({ success: true, data: newCard }, { status: 201 });
  } catch (error) {
    console.error("POST /api/cards failed", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
