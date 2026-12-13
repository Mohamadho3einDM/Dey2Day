import { connection } from "next/server";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/product-form";
import { requirePage } from "@/lib/admin-access";
import { listCategoryNames } from "@/lib/categories";
import { getProductById } from "@/lib/products";

interface EditProductPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: EditProductPageProps) {
  await connection();
  await requirePage("products");
  const { id } = await params;
  const product = await getProductById(id);
  if (!product) notFound();

  const categories = await listCategoryNames(false);
  return <ProductForm product={product} categories={categories} />;
}
