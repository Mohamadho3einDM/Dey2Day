import { ProductForm } from "@/components/admin/product-form";
import { requirePage } from "@/lib/admin-access";
import { listCategoryNames } from "@/lib/categories";

export default async function NewProductPage() {
  await requirePage("products");
  const categories = await listCategoryNames(false);
  return <ProductForm categories={categories} />;
}
