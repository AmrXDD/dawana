import { requireAdmin } from "@/lib/auth/admin";
import { PageHead } from "@/components/admin/Shell";
import CategoriesManager from "@/components/admin/CategoriesManager";
import { getCategories } from "@/lib/admin-data";

export const metadata = { title: "Categories" };
export const dynamic = "force-dynamic";

export default async function AdminCategoriesPage() {
  await requireAdmin("catalog");
  const categories = await getCategories();

  return (
    <>
      <PageHead
        title="Categories"
        description="What kind of product each one is. Every product belongs to one, and the public site is split by them."
      />
      <CategoriesManager
        initialCategories={categories.rows}
        configured={categories.configured}
        available={categories.available}
      />
    </>
  );
}
