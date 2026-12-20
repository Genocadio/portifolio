import { getProviderKeyStatus } from "@/lib/ai-chat";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ providers: getProviderKeyStatus() });
}
