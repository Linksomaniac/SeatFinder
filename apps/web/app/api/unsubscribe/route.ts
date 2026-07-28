import { NextResponse } from "next/server";
import { getSupabase } from "@/app/lib/supabase";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  if (!token) {
    return NextResponse.json({ error: "Missing token" }, { status: 400 });
  }

  try {
    const supabase = getSupabase();
    const { error } = await supabase
      .from("subscriptions")
      .update({ status: "cancelled" })
      .eq("unsubscribe_token", token);
    if (error) throw error;
  } catch (err) {
    console.error("unsubscribe failed:", (err as Error).message);
    return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
  }

  return NextResponse.redirect(new URL("/unsubscribed", request.url));
}
