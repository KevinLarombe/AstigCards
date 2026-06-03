import { NextRequest, NextResponse } from "next/server";
import { updateCard, deleteCard, getCardById } from "@/lib/db";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PUT(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const cardId = parseInt(id, 10);
    
    if (isNaN(cardId)) {
      return NextResponse.json(
        { success: false, error: "Invalid card ID format. ID must be an integer." },
        { status: 400 }
      );
    }

    const existingCard = await getCardById(cardId);
    if (!existingCard) {
      return NextResponse.json(
        { success: false, error: `Card with ID ${cardId} not found.` },
        { status: 404 }
      );
    }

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
    const updates: any = {};

    if (front !== undefined) {
      if (typeof front !== 'string' || front.trim() === '') {
        return NextResponse.json(
          { success: false, error: "Front text cannot be empty and must be a valid string." },
          { status: 400 }
        );
      }
      updates.front = front.trim();
    }

    if (back !== undefined) {
      if (typeof back !== 'string' || back.trim() === '') {
        return NextResponse.json(
          { success: false, error: "Back text cannot be empty and must be a valid string." },
          { status: 400 }
        );
      }
      updates.back = back.trim();
    }

    if (category !== undefined) {
      if (typeof category !== 'string' || category.trim() === '') {
        return NextResponse.json(
          { success: false, error: "Category cannot be empty and must be a valid string." },
          { status: 400 }
        );
      }
      updates.category = category.trim();
    }

    if (difficulty !== undefined) {
      const validDifficulties = ['Easy', 'Medium', 'Hard'];
      if (!validDifficulties.includes(difficulty)) {
        return NextResponse.json(
          { success: false, error: "Difficulty must be one of: 'Easy', 'Medium', 'Hard'." },
          { status: 400 }
        );
      }
      updates.difficulty = difficulty;
    }

    const updated = await updateCard(cardId, updates);
    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("PUT /api/cards/[id] failed", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const { id } = await context.params;
    const cardId = parseInt(id, 10);
    
    if (isNaN(cardId)) {
      return NextResponse.json(
        { success: false, error: "Invalid card ID format. ID must be an integer." },
        { status: 400 }
      );
    }

    const deleted = await deleteCard(cardId);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: `Card with ID ${cardId} not found.` },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, message: `Card with ID ${cardId} successfully deleted.` });
  } catch (error) {
    console.error("DELETE /api/cards/[id] failed", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
