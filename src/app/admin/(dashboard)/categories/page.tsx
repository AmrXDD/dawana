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
        description="The therapeutic areas. Every product belongs to one, each has its own page on the site, and each lists the suppliers that support it."
      />
      <CategoriesManager
        initialCategories={categories.rows}
        configured={categories.configured}
        available={categories.available}
        suppliersAvailable={categories.suppliersAvailable}
      />
    </>
  );
}
