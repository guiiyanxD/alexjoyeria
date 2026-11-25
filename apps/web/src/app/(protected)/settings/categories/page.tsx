import { CatalogCrudManager } from '@/components/features/settings/catalog-crud-manager';

export default function SettingsCategoriesPage() {
  return (
    <CatalogCrudManager
      endpoint="categories"
      title="Categorías de Joyas"
      description="Organiza las líneas de joyería disponibles al registrar piezas y filtrar el inventario"
      itemSingular="categoría"
      gender="f"
      placeholder="Ej. Gargantillas"
    />
  );
}
