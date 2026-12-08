import { ProductForm } from "@/components/admin/product-form";
import { listCategoryNames } from "@/lib/categories";

export default async function NewProductPage() {
  const categories = await listCategoryNames(false);
  return <ProductForm categories={categories} />;
}
