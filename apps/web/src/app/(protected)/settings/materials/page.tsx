import { CatalogCrudManager } from '@/components/features/settings/catalog-crud-manager';

export default function SettingsMaterialsPage() {
  return (
    <CatalogCrudManager
      endpoint="materials"
      title="Materiales y Pureza"
      description="Administra metales preciosos, aleaciones y pureza (Oro 18K, Oro 24K, Plata 925)"
      itemSingular="material"
      placeholder="Ej. Oro Italiano 18K"
    />
  );
}
