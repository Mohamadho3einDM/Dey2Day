import { listProducts } from "@/lib/products";
import { clampLimit } from "@/lib/sql-safety";
import type { ProductStatusFilter } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const statusParam = searchParams.get("status");
  const status: ProductStatusFilter =
    statusParam === "active" || statusParam === "archived" ? statusParam : "all";
  const limitParam = clampLimit(searchParams.get("limit"), 0, 100);

  const products = await listProducts({
    q: searchParams.get("q") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    status,
    featured: searchParams.get("featured") === "true",
    limit: limitParam > 0 ? limitParam : undefined,
  });

  return Response.json(
    { count: products.length, products },
    { headers: { "cache-control": "no-store" } },
  );
}
