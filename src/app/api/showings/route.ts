
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { supabase } from "@/lib/supabase";

const showingSchema = z.object({
  address: z.string().trim().min(5).max(250),
  city: z.enum([
    "Brampton",
    "Mississauga",
    "Toronto",
    "Vaughan",
    "Oakville",
    "Milton",
  ]),
  showingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.enum(["Morning", "Midday", "Afternoon"]),
  agentName: z.string().trim().min(2).max(100),
  bookedForecast: z.object({
    score: z.number().min(0).max(100),
    precipitationProbability: z.number().min(0).max(100),
    precipitationMm: z.number().min(0),
    temperatureC: z.number(),
    windKph: z.number().min(0),
    cloudCover: z.number().min(0).max(100),
  }),
});

export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();
    const parsed = showingSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid showing details.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const {
      address,
      city,
      showingDate,
      timeSlot,
      agentName,
      bookedForecast,
    } = parsed.data;

    const { data, error } = await supabase
      .from("showings")
      .insert({
        address,
        city,
        showing_date: showingDate,
        time_slot: timeSlot,
        agent_name: agentName,
        booked_forecast: bookedForecast,
      })
      .select()
      .single();

    if (error) {
      console.error("Supabase insert error:", error);

      return NextResponse.json(
        { error: "Unable to save showing." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { message: "Showing saved successfully.", showing: data },
      { status: 201 }
    );
  } catch (error) {
    console.error("Save showing error:", error);

    return NextResponse.json(
      { error: "Unable to process showing request." },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("showings")
      .select("*")
      .order("showing_date", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Supabase fetch error:", error);

      return NextResponse.json(
        { error: "Unable to retrieve showings." },
        { status: 500 }
      );
    }

    return NextResponse.json({ showings: data ?? [] });
  } catch (error) {
    console.error("Get showings error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve showings." },
      { status: 500 }
    );
  }
}
