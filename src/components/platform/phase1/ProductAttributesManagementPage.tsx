import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Edit3,
  Eye,
  Layers,
  Link2,
  Plus,
  Power,
  Search,
  Sliders,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { usePhase1Config } from '../../../context/PlatformConfigPhase1Context';
import { useTopGo } from '../../../context/TopGoContext';
import {
  AttributeDataType,
  AttributeSelectOption,
  AttributeTemplate,
  Phase1Status,
  ProductAttribute,
} from '../../../types/platformConfigPhase1';
import { PlatformConfirmDialog, PlatformEmptyState } from '../PlatformUi';
import {
  ATTRIBUTE_TYPE_META,
  MultilingualNameFields,
  Phase1PageHeader,
  Phase1StatusBadge,
  SafeDeleteBlockedDialog,
} from './Phase1SharedUi';

interface AttributeFormState {
  id?: string;
  code: string;
  name: { en: string; km: string; zh: string };
  description: string;
  type: AttributeDataType;
  verticalId: string;
  applicableProductCategoryIds: string[];
  required: boolean;
  defaultValue: string;
  placeholder: string;
  unitLabel: string;
  options: AttributeSelectOption[];
  showOnProductDetail: boolean;
  useAsSearchFilter: boolean;
  displayOrder: number;
  status: Phase1Status;
}

interface TemplateFormState {
  id?: string;
  code: string;
  name: string;
  description: string;
  verticalId: string;
  attributeIds: string[];
  assignedProductCategoryIds: string[];
  status: Phase1Status;
}

export const ProductAttributesManagementPage: React.FC = () => {
  const { showToast } = useTopGo();
  const {
    verticals,
    productCategories,
    attributes,
    attributeTemplates,
    shops,
    mockProducts,
    getVerticalById,
    saveAttribute,
    toggleAttributeStatus,
    deleteAttribute,
    saveAttributeTemplate,
    toggleAttributeTemplateStatus,
    deleteAttributeTemplate,
    assignTemplateToCategories,
    saveMockProduct,
  } = usePhase1Config();

  const [activeTab, setActiveTab] = useState<'attributes' | 'templates'>('attributes');
  const [attrView, setAttrView] = useState<'list' | 'form'>('list');
  const [tplView, setTplView] = useState<'list' | 'form'>('list');

  // Attribute list filters
  const [attrSearch, setAttrSearch] = useState('');
  const [attrVertFilter, setAttrVertFilter] = useState<string>('ALL');
  const [attrCatFilter, setAttrCatFilter] = useState<string>('ALL');
  const [attrTypeFilter, setAttrTypeFilter] = useState<'ALL' | AttributeDataType>('ALL');
  const [attrStatusFilter, setAttrStatusFilter] = useState<'All' | Phase1Status>('All');

  // Template list filters
  const [tplSearch, setTplSearch] = useState('');
  const [tplVertFilter, setTplVertFilter] = useState<string>('ALL');
  const [tplStatusFilter, setTplStatusFilter] = useState<'All' | Phase1Status>('All');

  const defaultVertId = verticals.find((v) => v.status === 'Active')?.id ?? verticals[0]?.id ?? '';

  // Attribute Form
  const [attrForm, setAttrForm] = useState<AttributeFormState>({
    code: '',
    name: { en: '', km: '', zh: '' },
    description: '',
    type: 'single_select',
    verticalId: defaultVertId,
    applicableProductCategoryIds: [],
    required: false,
    defaultValue: '',
    placeholder: '',
    unitLabel: '',
    options: [],
    showOnProductDetail: true,
    useAsSearchFilter: true,
    displayOrder: 1,
    status: 'Active',
  });
  const [newOptLabel, setNewOptLabel] = useState('');
  const [newOptValue, setNewOptValue] = useState('');
  const [attrSnapshot, setAttrSnapshot] = useState('');
  const [attrFormError, setAttrFormError] = useState('');

  // Template Form
  const [tplForm, setTplForm] = useState<TemplateFormState>({
    code: '',
    name: '',
    description: '',
    verticalId: defaultVertId,
    attributeIds: [],
    assignedProductCategoryIds: [],
    status: 'Active',
  });
  const [tplSnapshot, setTplSnapshot] = useState('');
  const [tplFormError, setTplFormError] = useState('');

  // Modals
  const [discardDialog, setDiscardDialog] = useState<'attr' | 'tpl' | null>(null);
  const [deleteAttrTarget, setDeleteAttrTarget] = useState<ProductAttribute | null>(null);
  const [deleteTplTarget, setDeleteTplTarget] = useState<AttributeTemplate | null>(null);
  const [blockedDialog, setBlockedDialog] = useState<{
    open: boolean;
    title: string;
    reason: string;
    onDisable?: () => void;
    disableLabel?: string;
  }>({ open: false, title: '', reason: '' });

  // Assign Template Modal
  const [assignModalTpl, setAssignModalTpl] = useState<AttributeTemplate | null>(null);
  const [assignSelectedCatIds, setAssignSelectedCatIds] = useState<string[]>([]);

  // Template Preview & Interactive Simulated Product Creation Modal
  const [previewTpl, setPreviewTpl] = useState<AttributeTemplate | null>(null);
  const [simProdName, setSimProdName] = useState('');
  const [simProdPrice, setSimProdPrice] = useState('12.00');
  const [simProdCategoryId, setSimProdCategoryId] = useState('');
  const [simProdValues, setSimProdValues] = useState<Record<string, string | string[] | boolean>>(
    {}
  );
  const [simProdError, setSimProdError] = useState('');

  const filteredAttrCategoryOptions = useMemo(
    () =>
      productCategories.filter(
        (c) => attrVertFilter === 'ALL' || c.verticalId === attrVertFilter
      ),
    [productCategories, attrVertFilter]
  );

  const filteredAttributes = useMemo(() => {
    const q = attrSearch.trim().toLowerCase();
    return attributes
      .filter((a) => {
        if (attrVertFilter !== 'ALL' && a.verticalId !== attrVertFilter) return false;
        if (attrCatFilter !== 'ALL' && !a.applicableProductCategoryIds.includes(attrCatFilter)) {
          return false;
        }
        if (attrTypeFilter !== 'ALL' && a.type !== attrTypeFilter) return false;
        if (attrStatusFilter !== 'All' && a.status !== attrStatusFilter) return false;
        if (!q) return true;
        return (
          a.name.en.toLowerCase().includes(q) ||
          a.name.km.toLowerCase().includes(q) ||
          a.name.zh.toLowerCase().includes(q) ||
          a.code.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const va = getVerticalById(a.verticalId)?.displayOrder ?? 99;
        const vb = getVerticalById(b.verticalId)?.displayOrder ?? 99;
        if (va !== vb) return va - vb;
        return a.displayOrder - b.displayOrder;
      });
  }, [
    attributes,
    attrSearch,
    attrVertFilter,
    attrCatFilter,
    attrTypeFilter,
    attrStatusFilter,
    getVerticalById,
  ]);

  const filteredTemplates = useMemo(() => {
    const q = tplSearch.trim().toLowerCase();
    return attributeTemplates.filter((t) => {
      if (tplVertFilter !== 'ALL' && t.verticalId !== tplVertFilter) return false;
      if (tplStatusFilter !== 'All' && t.status !== tplStatusFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.code.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
      );
    });
  }, [attributeTemplates, tplSearch, tplVertFilter, tplStatusFilter]);

  const openCreateAttr = () => {
    const vertId = attrVertFilter !== 'ALL' ? attrVertFilter : defaultVertId;
    const next: AttributeFormState = {
      code: '',
      name: { en: '', km: '', zh: '' },
      description: '',
      type: 'single_select',
      verticalId: vertId,
      applicableProductCategoryIds: [],
      required: false,
      defaultValue: '',
      placeholder: '',
      unitLabel: '',
      options: [
        { id: `opt_${Date.now()}_1`, label: 'Option 1', value: 'option_1', enabled: true, displayOrder: 1 },
      ],
      showOnProductDetail: true,
      useAsSearchFilter: true,
      displayOrder: attributes.filter((a) => a.verticalId === vertId).length + 1,
      status: 'Active',
    };
    setAttrForm(next);
    setAttrSnapshot(JSON.stringify(next));
    setAttrFormError('');
    setNewOptLabel('');
    setNewOptValue('');
    setAttrView('form');
  };

  const openEditAttr = (attr: ProductAttribute) => {
    const next: AttributeFormState = {
      id: attr.id,
      code: attr.code,
      name: { ...attr.name },
      description: attr.description,
      type: attr.type,
      verticalId: attr.verticalId,
      applicableProductCategoryIds: [...attr.applicableProductCategoryIds],
      required: attr.required,
      defaultValue: attr.defaultValue,
      placeholder: attr.placeholder,
      unitLabel: attr.unitLabel ?? '',
      options: attr.options.map((o) => ({ ...o })),
      showOnProductDetail: attr.showOnProductDetail,
      useAsSearchFilter: attr.useAsSearchFilter,
      displayOrder: attr.displayOrder,
      status: attr.status,
    };
    setAttrForm(next);
    setAttrSnapshot(JSON.stringify(next));
    setAttrFormError('');
    setNewOptLabel('');
    setNewOptValue('');
    setAttrView('form');
  };

  const openCreateTpl = () => {
    const vertId = tplVertFilter !== 'ALL' ? tplVertFilter : defaultVertId;
    const next: TemplateFormState = {
      code: '',
      name: '',
      description: '',
      verticalId: vertId,
      attributeIds: [],
      assignedProductCategoryIds: [],
      status: 'Active',
    };
    setTplForm(next);
    setTplSnapshot(JSON.stringify(next));
    setTplFormError('');
    setTplView('form');
  };

  const openEditTpl = (tpl: AttributeTemplate) => {
    const assigned = productCategories
      .filter((c) => c.attributeTemplateId === tpl.id)
      .map((c) => c.id);
    const next: TemplateFormState = {
      id: tpl.id,
      code: tpl.code,
      name: tpl.name,
      description: tpl.description,
      verticalId: tpl.verticalId,
      attributeIds: [...tpl.attributeIds],
      assignedProductCategoryIds: assigned,
      status: tpl.status,
    };
    setTplForm(next);
    setTplSnapshot(JSON.stringify(next));
    setTplFormError('');
    setTplView('form');
  };

  const openAssignCategoriesModal = (tpl: AttributeTemplate) => {
    setAssignModalTpl(tpl);
    setAssignSelectedCatIds(
      productCategories.filter((c) => c.attributeTemplateId === tpl.id).map((c) => c.id)
    );
  };

  const openPreviewModal = (tpl: AttributeTemplate) => {
    setPreviewTpl(tpl);
    const linkedCats = productCategories.filter(
      (c) => c.verticalId === tpl.verticalId && c.attributeTemplateId === tpl.id
    );
    setSimProdCategoryId(
      linkedCats[0]?.id ??
        productCategories.find((c) => c.verticalId === tpl.verticalId)?.id ??
        ''
    );
    setSimProdName('');
    setSimProdPrice('15.00');
    const defaults: Record<string, string | string[] | boolean> = {};
    tpl.attributeIds.forEach((aid) => {
      const a = attributes.find((x) => x.id === aid);
      if (!a) return;
      if (a.type === 'multiple_select') defaults[a.id] = [];
      else if (a.type === 'boolean') defaults[a.id] = a.defaultValue === 'true';
      else defaults[a.id] = a.defaultValue || '';
    });
    setSimProdValues(defaults);
    setSimProdError('');
  };

  const isAttrDirty = attrView === 'form' && JSON.stringify(attrForm) !== attrSnapshot;
  const isTplDirty = tplView === 'form' && JSON.stringify(tplForm) !== tplSnapshot;

  const isSelectType = attrForm.type === 'single_select' || attrForm.type === 'multiple_select';

  const handleAddSelectOption = () => {
    const label = newOptLabel.trim();
    if (!label) return;
    const value = newOptValue.trim() || label.toLowerCase().replace(/\s+/g, '_');
    setAttrForm((prev) => ({
      ...prev,
      options: [
        ...prev.options,
        {
          id: `opt_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          label,
          value,
          enabled: true,
          displayOrder: prev.options.length + 1,
        },
      ],
    }));
    setNewOptLabel('');
    setNewOptValue('');
  };

  const moveSelectOption = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= attrForm.options.length) return;
    setAttrForm((prev) => {
      const next = [...prev.options];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return {
        ...prev,
        options: next.map((o, idx) => ({ ...o, displayOrder: idx + 1 })),
      };
    });
  };

  const handleSaveAttr = (e: React.FormEvent) => {
    e.preventDefault();
    setAttrFormError('');
    const res = saveAttribute({
      id: attrForm.id,
      code: attrForm.code,
      name: attrForm.name,
      description: attrForm.description,
      type: attrForm.type,
      verticalId: attrForm.verticalId,
      applicableProductCategoryIds: attrForm.applicableProductCategoryIds,
      required: attrForm.required,
      defaultValue: attrForm.defaultValue,
      placeholder: attrForm.placeholder,
      unitLabel: attrForm.unitLabel.trim() || undefined,
      options: attrForm.options,
      showOnProductDetail: attrForm.showOnProductDetail,
      useAsSearchFilter: attrForm.useAsSearchFilter,
      displayOrder: attrForm.displayOrder,
      status: attrForm.status,
    });
    if (!res.ok) {
      setAttrFormError(res.error || 'Could not save Attribute.');
      return;
    }
    showToast(
      attrForm.id
        ? `Updated Attribute "${attrForm.name.en.trim()}"`
        : `Created Attribute "${attrForm.name.en.trim()}"`
    );
    setAttrView('list');
  };

  const handleSaveTpl = (e: React.FormEvent) => {
    e.preventDefault();
    setTplFormError('');
    const res = saveAttributeTemplate({
      id: tplForm.id,
      code: tplForm.code,
      name: tplForm.name,
      description: tplForm.description,
      verticalId: tplForm.verticalId,
      attributeIds: tplForm.attributeIds,
      assignedProductCategoryIds: tplForm.assignedProductCategoryIds,
      status: tplForm.status,
    });
    if (!res.ok) {
      setTplFormError(res.error || 'Could not save Attribute Template.');
      return;
    }
    showToast(
      tplForm.id
        ? `Updated Attribute Template "${tplForm.name.trim()}"`
        : `Created Attribute Template "${tplForm.name.trim()}"`
    );
    setTplView('list');
  };

  const handleSimProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!previewTpl) return;
    setSimProdError('');
    if (!simProdName.trim()) {
      setSimProdError('Product / Offering Name is required.');
      return;
    }
    if (!simProdCategoryId) {
      setSimProdError('Please select a Product Category.');
      return;
    }
    const tplAttrs = previewTpl.attributeIds
      .map((id) => attributes.find((a) => a.id === id))
      .filter((a): a is ProductAttribute => Boolean(a && a.status === 'Active'));

    for (const attr of tplAttrs) {
      if (!attr.required) continue;
      const val = simProdValues[attr.id];
      if (attr.type === 'multiple_select') {
        if (!Array.isArray(val) || val.length === 0) {
          setSimProdError(`Required attribute "${attr.name.en}" must have at least one selection.`);
          return;
        }
      } else if (attr.type !== 'boolean') {
        if (typeof val !== 'string' || !val.trim()) {
          setSimProdError(`Required attribute "${attr.name.en}" cannot be empty.`);
          return;
        }
      }
    }

    const matchingShop = shops.find((s) => s.verticalId === previewTpl.verticalId) ?? shops[0];
    saveMockProduct({
      shopId: matchingShop?.id ?? 'SHP-2001',
      verticalId: previewTpl.verticalId,
      productCategoryId: simProdCategoryId,
      name: simProdName,
      priceUsd: Number(simProdPrice) || 0,
      status: 'Active',
      attributeValues: simProdValues,
    });
    showToast(`Validated & saved mock product "${simProdName.trim()}" using "${previewTpl.name}"`);
    setPreviewTpl(null);
  };

  const handleAttemptDeleteAttr = (attr: ProductAttribute) => {
    const usedTemplates = attributeTemplates.filter((t) => t.attributeIds.includes(attr.id));
    const usedProducts = mockProducts.filter((p) => attr.id in p.attributeValues);
    if (usedTemplates.length > 0 || usedProducts.length > 0) {
      const res = deleteAttribute(attr.id);
      setBlockedDialog({
        open: true,
        title: `Cannot Delete "${attr.name.en}"`,
        reason: res.error || 'Attribute is referenced by templates or products.',
        onDisable:
          attr.status === 'Active'
            ? () => {
                toggleAttributeStatus(attr.id);
                showToast(`Disabled Attribute "${attr.name.en}"`);
              }
            : undefined,
        disableLabel: 'Disable Attribute Instead',
      });
      return;
    }
    setDeleteAttrTarget(attr);
  };

  const handleAttemptDeleteTpl = (tpl: AttributeTemplate) => {
    const linkedCats = productCategories.filter((c) => c.attributeTemplateId === tpl.id);
    if (linkedCats.length > 0) {
      const res = deleteAttributeTemplate(tpl.id);
      setBlockedDialog({
        open: true,
        title: `Cannot Delete "${tpl.name}"`,
        reason: res.error || 'Template is assigned to product categories.',
        onDisable:
          tpl.status === 'Active'
            ? () => {
                toggleAttributeTemplateStatus(tpl.id);
                showToast(`Disabled Template "${tpl.name}"`);
              }
            : undefined,
        disableLabel: 'Disable Template Instead',
      });
      return;
    }
    setDeleteTplTarget(tpl);
  };

  // RENDER ATTRIBUTE FORM
  if (activeTab === 'attributes' && attrView === 'form') {
    const eligibleCategories = productCategories.filter(
      (c) => c.verticalId === attrForm.verticalId
    );
    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={
            attrForm.id
              ? `Edit Product Attribute — ${attrForm.name.en || attrForm.code}`
              : 'Create Product Attribute'
          }
          subtitle="Define dynamic product specifications, select options, and vertical/category scope."
          backLabel="Back to Attribute List"
          onBack={() => (isAttrDirty ? setDiscardDialog('attr') : setAttrView('list'))}
        />

        <form
          onSubmit={handleSaveAttr}
          className="bg-white rounded-xl border border-slate-200 overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-6">
            {attrFormError && (
              <div
                role="alert"
                className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-800"
              >
                {attrFormError}
              </div>
            )}

            <MultilingualNameFields
              label="Attribute Name"
              value={attrForm.name}
              onChange={(name) => setAttrForm((prev) => ({ ...prev, name }))}
              enPlaceholder="e.g., Spicy Level, Bed Type, Duration"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Attribute Code *
                </label>
                <input
                  type="text"
                  value={attrForm.code}
                  onChange={(e) =>
                    setAttrForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                  }
                  placeholder="e.g., FOOD_SPICY_LEVEL"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
                <p className="text-[11px] text-slate-400 mt-1">Unique across all verticals</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Attribute Type *
                </label>
                <select
                  value={attrForm.type}
                  onChange={(e) =>
                    setAttrForm((prev) => ({
                      ...prev,
                      type: e.target.value as AttributeDataType,
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {(Object.keys(ATTRIBUTE_TYPE_META) as AttributeDataType[]).map((t) => (
                    <option key={t} value={t}>
                      {ATTRIBUTE_TYPE_META[t].label}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-slate-400 mt-1">
                  {ATTRIBUTE_TYPE_META[attrForm.type].hint}
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Vertical *
                </label>
                <select
                  value={attrForm.verticalId}
                  onChange={(e) =>
                    setAttrForm((prev) => ({
                      ...prev,
                      verticalId: e.target.value,
                      applicableProductCategoryIds: [],
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {verticals.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name.en} ({v.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={attrForm.status}
                  onChange={(e) =>
                    setAttrForm((prev) => ({ ...prev, status: e.target.value as Phase1Status }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={2}
                value={attrForm.description}
                onChange={(e) => setAttrForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder="Explain how merchants configure this field and how users filter or view it..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Default Value
                </label>
                <input
                  type="text"
                  value={attrForm.defaultValue}
                  onChange={(e) =>
                    setAttrForm((prev) => ({ ...prev, defaultValue: e.target.value }))
                  }
                  placeholder="Optional default value"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Placeholder Text
                </label>
                <input
                  type="text"
                  value={attrForm.placeholder}
                  onChange={(e) =>
                    setAttrForm((prev) => ({ ...prev, placeholder: e.target.value }))
                  }
                  placeholder="Input hint shown to merchants"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              {(attrForm.type === 'measurement' || attrForm.type === 'number') && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Unit Label
                  </label>
                  <input
                    type="text"
                    value={attrForm.unitLabel}
                    onChange={(e) =>
                      setAttrForm((prev) => ({ ...prev, unitLabel: e.target.value }))
                    }
                    placeholder="e.g., mins, sqm, guests"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Display Order
                </label>
                <input
                  type="number"
                  min={1}
                  value={attrForm.displayOrder}
                  onChange={(e) =>
                    setAttrForm((prev) => ({
                      ...prev,
                      displayOrder: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            {/* Select Options Manager */}
            {isSelectType && (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                <div>
                  <h2 className="text-xs font-bold text-slate-900">
                    Managed Select Options ({attrForm.options.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Add, edit, reorder, or disable selectable choices for merchants and search filters.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={newOptLabel}
                    onChange={(e) => setNewOptLabel(e.target.value)}
                    placeholder="Option label (e.g., Mild, King Bed)"
                    className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <input
                    type="text"
                    value={newOptValue}
                    onChange={(e) => setNewOptValue(e.target.value)}
                    placeholder="Option key (optional, auto-generated)"
                    className="sm:w-52 px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono bg-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddSelectOption}
                    className="inline-flex items-center justify-center gap-1 px-3.5 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Option</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  {attrForm.options.map((opt, idx) => (
                    <div
                      key={opt.id}
                      className="bg-white rounded-lg border border-slate-200 px-3 py-2 flex flex-wrap items-center gap-2"
                    >
                      <span className="text-[11px] font-mono text-slate-400 w-5">
                        #{idx + 1}
                      </span>
                      <input
                        type="text"
                        value={opt.label}
                        onChange={(e) => {
                          const label = e.target.value;
                          setAttrForm((prev) => ({
                            ...prev,
                            options: prev.options.map((o) =>
                              o.id === opt.id ? { ...o, label } : o
                            ),
                          }));
                        }}
                        className="flex-1 min-w-[140px] px-2.5 py-1 border border-slate-200 rounded text-xs text-slate-900"
                      />
                      <input
                        type="text"
                        value={opt.value}
                        onChange={(e) => {
                          const value = e.target.value;
                          setAttrForm((prev) => ({
                            ...prev,
                            options: prev.options.map((o) =>
                              o.id === opt.id ? { ...o, value } : o
                            ),
                          }));
                        }}
                        className="w-32 px-2.5 py-1 border border-slate-200 rounded text-[11px] font-mono text-slate-600"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setAttrForm((prev) => ({
                            ...prev,
                            options: prev.options.map((o) =>
                              o.id === opt.id ? { ...o, enabled: !o.enabled } : o
                            ),
                          }))
                        }
                        className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                          opt.enabled
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {opt.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSelectOption(idx, -1)}
                          className="p-1 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === attrForm.options.length - 1}
                          onClick={() => moveSelectOption(idx, 1)}
                          className="p-1 rounded text-slate-500 hover:bg-slate-100 disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setAttrForm((prev) => ({
                              ...prev,
                              options: prev.options.filter((o) => o.id !== opt.id),
                            }))
                          }
                          className="p-1 rounded text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Applicable Product Categories & Display Flags */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              <div className="space-y-2">
                <h2 className="text-xs font-bold text-slate-900">
                  Applicable Product Categories ({attrForm.applicableProductCategoryIds.length})
                </h2>
                <p className="text-[11px] text-slate-500">
                  Filtered to {getVerticalById(attrForm.verticalId)?.name.en ?? 'selected vertical'}.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
                  {eligibleCategories.map((cat) => {
                    const checked = attrForm.applicableProductCategoryIds.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setAttrForm((prev) => ({
                            ...prev,
                            applicableProductCategoryIds: checked
                              ? prev.applicableProductCategoryIds.filter((id) => id !== cat.id)
                              : [...prev.applicableProductCategoryIds, cat.id],
                          }))
                        }
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left text-xs cursor-pointer ${
                          checked
                            ? 'border-orange-500 bg-orange-50 text-orange-900 font-semibold'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {checked ? (
                          <CheckSquare className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <span className="truncate">{cat.name.en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="text-xs font-bold text-slate-900">
                  Validation & Display Configuration
                </h2>
                <div className="space-y-2">
                  {[
                    {
                      key: 'required',
                      label: 'Required Field on Product Creation',
                      desc: 'Merchants must fill this attribute before publishing.',
                      val: attrForm.required,
                      toggle: () => setAttrForm((p) => ({ ...p, required: !p.required })),
                    },
                    {
                      key: 'showOnProductDetail',
                      label: 'Show on User Product Detail Page',
                      desc: 'Displays attribute specification on the User Side App.',
                      val: attrForm.showOnProductDetail,
                      toggle: () =>
                        setAttrForm((p) => ({
                          ...p,
                          showOnProductDetail: !p.showOnProductDetail,
                        })),
                    },
                    {
                      key: 'useAsSearchFilter',
                      label: 'Use as Search / Category Filter',
                      desc: 'Allows users to filter listings using this attribute.',
                      val: attrForm.useAsSearchFilter,
                      toggle: () =>
                        setAttrForm((p) => ({
                          ...p,
                          useAsSearchFilter: !p.useAsSearchFilter,
                        })),
                    },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={item.toggle}
                      className={`w-full flex items-start gap-2.5 p-3 rounded-lg border text-left cursor-pointer ${
                        item.val
                          ? 'border-orange-300 bg-orange-50/50'
                          : 'border-slate-200 bg-white hover:bg-slate-50'
                      }`}
                    >
                      {item.val ? (
                        <CheckSquare className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="text-xs font-semibold text-slate-900">{item.label}</p>
                        <p className="text-[11px] text-slate-500">{item.desc}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => (isAttrDirty ? setDiscardDialog('attr') : setAttrView('list'))}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              {attrForm.id ? 'Save Attribute Changes' : 'Create Attribute'}
            </button>
          </div>
        </form>

        <PlatformConfirmDialog
          open={discardDialog === 'attr'}
          title="Discard Unsaved Attribute Changes?"
          description="Leave this attribute editor without saving changes?"
          confirmLabel="Discard"
          tone="danger"
          onCancel={() => setDiscardDialog(null)}
          onConfirm={() => {
            setDiscardDialog(null);
            setAttrView('list');
          }}
        />
      </div>
    );
  }

  // RENDER TEMPLATE FORM
  if (activeTab === 'templates' && tplView === 'form') {
    const eligibleAttributes = attributes.filter((a) => a.verticalId === tplForm.verticalId);
    const eligibleCategories = productCategories.filter(
      (c) => c.verticalId === tplForm.verticalId
    );
    return (
      <div className="space-y-5">
        <Phase1PageHeader
          title={
            tplForm.id
              ? `Edit Attribute Template — ${tplForm.name || tplForm.code}`
              : 'Create Attribute Template'
          }
          subtitle="Bundle reusable vertical attributes and assign the template directly to Product Categories."
          backLabel="Back to Attribute Templates"
          onBack={() => (isTplDirty ? setDiscardDialog('tpl') : setTplView('list'))}
        />

        <form
          onSubmit={handleSaveTpl}
          className="bg-white rounded-xl border border-slate-200 overflow-hidden"
        >
          <div className="p-5 sm:p-6 space-y-6">
            {tplFormError && (
              <div
                role="alert"
                className="rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-medium text-rose-800"
              >
                {tplFormError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Template Name *
                </label>
                <input
                  type="text"
                  value={tplForm.name}
                  onChange={(e) => setTplForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g., Food Attributes, Hotel Room Attributes"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Template Code *
                </label>
                <input
                  type="text"
                  value={tplForm.code}
                  onChange={(e) =>
                    setTplForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                  }
                  placeholder="e.g., TPL_FOOD"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={tplForm.status}
                  onChange={(e) =>
                    setTplForm((prev) => ({ ...prev, status: e.target.value as Phase1Status }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Vertical *
                </label>
                <select
                  value={tplForm.verticalId}
                  onChange={(e) =>
                    setTplForm((prev) => ({
                      ...prev,
                      verticalId: e.target.value,
                      attributeIds: [],
                      assignedProductCategoryIds: [],
                    }))
                  }
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                >
                  {verticals.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name.en} ({v.code})
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Description
                </label>
                <input
                  type="text"
                  value={tplForm.description}
                  onChange={(e) =>
                    setTplForm((prev) => ({ ...prev, description: e.target.value }))
                  }
                  placeholder="Summary of product specifications covered by this template..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2 border-t border-slate-100">
              <div className="space-y-2.5">
                <div>
                  <h2 className="text-xs font-bold text-slate-900">
                    Included Attributes ({tplForm.attributeIds.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Only attributes in the selected Business Vertical are shown.
                  </p>
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {eligibleAttributes.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No attributes created yet for this vertical.
                    </p>
                  ) : (
                    eligibleAttributes.map((attr) => {
                      const checked = tplForm.attributeIds.includes(attr.id);
                      return (
                        <button
                          key={attr.id}
                          type="button"
                          onClick={() =>
                            setTplForm((prev) => ({
                              ...prev,
                              attributeIds: checked
                                ? prev.attributeIds.filter((id) => id !== attr.id)
                                : [...prev.attributeIds, attr.id],
                            }))
                          }
                          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left text-xs cursor-pointer ${
                            checked
                              ? 'border-orange-500 bg-orange-50 text-orange-900 font-semibold'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            {checked ? (
                              <CheckSquare className="w-4 h-4 text-orange-600 shrink-0" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-400 shrink-0" />
                            )}
                            <span className="truncate">{attr.name.en}</span>
                          </span>
                          <span className="flex items-center gap-1.5 shrink-0">
                            {attr.required && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 font-semibold">
                                Required
                              </span>
                            )}
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {ATTRIBUTE_TYPE_META[attr.type].label}
                            </span>
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <h2 className="text-xs font-bold text-slate-900">
                    Assign to Product Categories ({tplForm.assignedProductCategoryIds.length})
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Selected categories will render this template’s fields during product creation.
                  </p>
                </div>
                <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                  {eligibleCategories.map((cat) => {
                    const checked = tplForm.assignedProductCategoryIds.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() =>
                          setTplForm((prev) => ({
                            ...prev,
                            assignedProductCategoryIds: checked
                              ? prev.assignedProductCategoryIds.filter((id) => id !== cat.id)
                              : [...prev.assignedProductCategoryIds, cat.id],
                          }))
                        }
                        className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left text-xs cursor-pointer ${
                          checked
                            ? 'border-orange-500 bg-orange-50 text-orange-900 font-semibold'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          {checked ? (
                            <CheckSquare className="w-4 h-4 text-orange-600 shrink-0" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="truncate">
                            {cat.parentId ? '↳ ' : ''}
                            {cat.name.en}
                          </span>
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">{cat.code}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => (isTplDirty ? setDiscardDialog('tpl') : setTplView('list'))}
              className="px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              {tplForm.id ? 'Save Template Changes' : 'Create Attribute Template'}
            </button>
          </div>
        </form>

        <PlatformConfirmDialog
          open={discardDialog === 'tpl'}
          title="Discard Unsaved Template Changes?"
          description="Leave this template editor without saving changes?"
          confirmLabel="Discard"
          tone="danger"
          onCancel={() => setDiscardDialog(null)}
          onConfirm={() => {
            setDiscardDialog(null);
            setTplView('list');
          }}
        />
      </div>
    );
  }

  // MAIN LIST VIEW (ATTRIBUTES TAB OR TEMPLATES TAB)
  return (
    <div className="space-y-5">
      <Phase1PageHeader
        title="Product Attributes Management"
        subtitle="Configure reusable vertical-specific product attributes, option lists, and Attribute Templates linked to Product Categories."
        actions={
          activeTab === 'attributes' ? (
            <button
              type="button"
              onClick={openCreateAttr}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Attribute</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={openCreateTpl}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create Attribute Template</span>
            </button>
          )
        }
      />

      {/* Module Tabs */}
      <div className="bg-white rounded-xl border border-slate-200 px-3 flex items-center gap-1">
        <button
          type="button"
          onClick={() => setActiveTab('attributes')}
          className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'attributes'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Product Attributes ({attributes.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('templates')}
          className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
            activeTab === 'templates'
              ? 'border-orange-500 text-orange-600'
              : 'border-transparent text-slate-500 hover:text-slate-900'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Attribute Templates ({attributeTemplates.length})</span>
        </button>
      </div>

      {activeTab === 'attributes' ? (
        <>
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col xl:flex-row gap-3 items-stretch xl:items-center justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={attrSearch}
                onChange={(e) => setAttrSearch(e.target.value)}
                placeholder="Search attribute name or code..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={attrVertFilter}
                onChange={(e) => {
                  setAttrVertFilter(e.target.value);
                  setAttrCatFilter('ALL');
                }}
                aria-label="Filter attributes by vertical"
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
              >
                <option value="ALL">All Verticals</option>
                {verticals.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name.en}
                  </option>
                ))}
              </select>

              <select
                value={attrCatFilter}
                onChange={(e) => setAttrCatFilter(e.target.value)}
                aria-label="Filter attributes by product category"
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
              >
                <option value="ALL">All Product Categories</option>
                {filteredAttrCategoryOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name.en}
                  </option>
                ))}
              </select>

              <select
                value={attrTypeFilter}
                onChange={(e) => setAttrTypeFilter(e.target.value as 'ALL' | AttributeDataType)}
                aria-label="Filter attributes by type"
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
              >
                <option value="ALL">All 8 Types</option>
                {(Object.keys(ATTRIBUTE_TYPE_META) as AttributeDataType[]).map((t) => (
                  <option key={t} value={t}>
                    {ATTRIBUTE_TYPE_META[t].label}
                  </option>
                ))}
              </select>

              <select
                value={attrStatusFilter}
                onChange={(e) => setAttrStatusFilter(e.target.value as 'All' | Phase1Status)}
                aria-label="Filter attributes by status"
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          {filteredAttributes.length === 0 ? (
            <PlatformEmptyState
              title="No Product Attributes found"
              description="Try clearing filters or create a new Product Attribute."
            />
          ) : (
            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Attribute</th>
                      <th className="py-3 px-4 font-semibold">Code</th>
                      <th className="py-3 px-4 font-semibold">Type</th>
                      <th className="py-3 px-4 font-semibold">Vertical</th>
                      <th className="py-3 px-4 font-semibold">Categories</th>
                      <th className="py-3 px-4 font-semibold">Required</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredAttributes.map((attr) => {
                      const vert = getVerticalById(attr.verticalId);
                      const meta = ATTRIBUTE_TYPE_META[attr.type];
                      return (
                        <tr key={attr.id} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4">
                            <p className="font-semibold text-slate-900">{attr.name.en}</p>
                            <p className="text-[11px] text-slate-400 truncate max-w-[190px]">
                              {[attr.name.km, attr.name.zh].filter(Boolean).join(' · ') || '—'}
                            </p>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                            {attr.code}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            {attr.unitLabel && (
                              <span className="ml-1 text-[11px] text-slate-400">
                                ({attr.unitLabel})
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px] font-medium">
                              {vert?.name.en ?? attr.verticalId}
                            </span>
                          </td>
                          <td className="py-3 px-4 tabular-nums text-slate-600">
                            {attr.applicableProductCategoryIds.length} linked
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                                attr.required
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {attr.required ? 'Required' : 'Optional'}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <Phase1StatusBadge status={attr.status} />
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => openEditAttr(attr)}
                                title="Edit Attribute"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  toggleAttributeStatus(attr.id);
                                  showToast(
                                    `Attribute "${attr.name.en}" ${attr.status === 'Active' ? 'disabled' : 'enabled'}`
                                  );
                                }}
                                title={attr.status === 'Active' ? 'Disable' : 'Enable'}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                              >
                                <Power className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAttemptDeleteAttr(attr)}
                                title="Delete Attribute"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={tplSearch}
                onChange={(e) => setTplSearch(e.target.value)}
                placeholder="Search template name or code..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-orange-500"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={tplVertFilter}
                onChange={(e) => setTplVertFilter(e.target.value)}
                aria-label="Filter templates by vertical"
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
              >
                <option value="ALL">All Verticals</option>
                {verticals.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name.en}
                  </option>
                ))}
              </select>
              <select
                value={tplStatusFilter}
                onChange={(e) => setTplStatusFilter(e.target.value as 'All' | Phase1Status)}
                aria-label="Filter templates by status"
                className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-700"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
          </div>

          {filteredTemplates.length === 0 ? (
            <PlatformEmptyState
              title="No Attribute Templates found"
              description="Create a new Attribute Template to group reusable attributes for Product Categories."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredTemplates.map((tpl) => {
                const vert = getVerticalById(tpl.verticalId);
                const tplAttrs = tpl.attributeIds
                  .map((id) => attributes.find((a) => a.id === id))
                  .filter((a): a is ProductAttribute => Boolean(a));
                const linkedCats = productCategories.filter(
                  (c) => c.attributeTemplateId === tpl.id
                );

                return (
                  <div
                    key={tpl.id}
                    className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display font-bold text-slate-900 text-sm">
                              {tpl.name}
                            </h2>
                            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              {tpl.code}
                            </span>
                            <Phase1StatusBadge status={tpl.status} />
                          </div>
                          <p className="text-xs text-slate-500 mt-1">{tpl.description}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded bg-orange-50 text-orange-700 text-[11px] font-semibold shrink-0">
                          {vert?.name.en ?? tpl.verticalId}
                        </span>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                          Included Attributes ({tplAttrs.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {tplAttrs.map((a) => (
                            <span
                              key={a.id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px]"
                            >
                              <span>{a.name.en}</span>
                              {a.required && <span className="text-rose-600 font-bold">*</span>}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div>
                        <p className="text-[11px] font-semibold text-slate-500 mb-1.5">
                          Assigned Product Categories ({linkedCats.length})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {linkedCats.length === 0 ? (
                            <span className="text-[11px] text-slate-400">
                              No Product Categories assigned
                            </span>
                          ) : (
                            linkedCats.slice(0, 5).map((c) => (
                              <span
                                key={c.id}
                                className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-medium"
                              >
                                {c.name.en}
                              </span>
                            ))
                          )}
                          {linkedCats.length > 5 && (
                            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px]">
                              +{linkedCats.length - 5} more
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openPreviewModal(tpl)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-semibold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Preview Product Form</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openAssignCategoriesModal(tpl)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer"
                        >
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Assign Categories</span>
                        </button>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditTpl(tpl)}
                          title="Edit Template"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-orange-600 hover:bg-orange-50 cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleAttributeTemplateStatus(tpl.id);
                            showToast(
                              `Template "${tpl.name}" ${tpl.status === 'Active' ? 'disabled' : 'enabled'}`
                            );
                          }}
                          title={tpl.status === 'Active' ? 'Disable' : 'Enable'}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                        >
                          <Power className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAttemptDeleteTpl(tpl)}
                          title="Delete Template"
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Assign Template to Product Categories Modal */}
      {assignModalTpl && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Assign ${assignModalTpl.name}`}
        >
          <div className="bg-white rounded-xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  Assign Template — {assignModalTpl.name}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Select {getVerticalById(assignModalTpl.verticalId)?.name.en} Product Categories to
                  use this template.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalTpl(null)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 max-h-80 overflow-y-auto space-y-1.5">
              {productCategories
                .filter((c) => c.verticalId === assignModalTpl.verticalId)
                .map((cat) => {
                  const checked = assignSelectedCatIds.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setAssignSelectedCatIds((prev) =>
                          checked ? prev.filter((id) => id !== cat.id) : [...prev, cat.id]
                        )
                      }
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs cursor-pointer ${
                        checked
                          ? 'border-orange-500 bg-orange-50 text-orange-900 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-orange-600" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400" />
                        )}
                        <span>
                          {cat.parentId ? '↳ ' : ''}
                          {cat.name.en}
                        </span>
                      </span>
                      <span className="font-mono text-[11px] text-slate-400">{cat.code}</span>
                    </button>
                  );
                })}
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalTpl(null)}
                className="px-3.5 py-2 border border-slate-300 bg-white rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  assignTemplateToCategories(assignModalTpl.id, assignSelectedCatIds);
                  showToast(
                    `Assigned "${assignModalTpl.name}" to ${assignSelectedCatIds.length} Product Category(s)`
                  );
                  setAssignModalTpl(null);
                }}
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Save Assignments
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Template Preview + Simulated Product Creation Modal */}
      {previewTpl && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewTpl.name}`}
        >
          <form
            onSubmit={handleSimProductSubmit}
            className="bg-white rounded-xl w-full max-w-xl shadow-2xl border border-slate-200 overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-slate-900 text-sm">
                  Simulated Product Form — {previewTpl.name}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Test dynamic required/optional attributes rendered for{' '}
                  {getVerticalById(previewTpl.verticalId)?.name.en} merchants.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewTpl(null)}
                className="p-1 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 max-h-[70vh] overflow-y-auto space-y-4">
              {simProdError && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-800 font-medium">
                  {simProdError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product / Offering Name *
                  </label>
                  <input
                    type="text"
                    value={simProdName}
                    onChange={(e) => setSimProdName(e.target.value)}
                    placeholder="Enter sample product name..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={simProdPrice}
                    onChange={(e) => setSimProdPrice(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Product Category *
                </label>
                <select
                  value={simProdCategoryId}
                  onChange={(e) => setSimProdCategoryId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white"
                >
                  <option value="">Select category...</option>
                  {productCategories
                    .filter((c) => c.verticalId === previewTpl.verticalId)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name.en}
                        {c.attributeTemplateId === previewTpl.id ? ' (Uses this Template)' : ''}
                      </option>
                    ))}
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <p className="text-xs font-bold text-slate-900">
                  Template Attributes ({previewTpl.attributeIds.length})
                </p>
                {previewTpl.attributeIds.map((aid) => {
                  const attr = attributes.find((a) => a.id === aid);
                  if (!attr || attr.status !== 'Active') return null;
                  const val = simProdValues[attr.id];
                  const enabledOpts = attr.options.filter((o) => o.enabled);

                  return (
                    <div key={attr.id} className="rounded-lg border border-slate-200 p-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-xs font-semibold text-slate-800">
                          {attr.name.en}
                          {attr.required && <span className="text-rose-500 ml-0.5">*</span>}
                          {attr.unitLabel && (
                            <span className="text-slate-400 font-normal ml-1">
                              ({attr.unitLabel})
                            </span>
                          )}
                        </label>
                        <span className="text-[10px] text-slate-400">
                          {ATTRIBUTE_TYPE_META[attr.type].label}
                        </span>
                      </div>

                      {attr.type === 'single_select' && (
                        <select
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            setSimProdValues((p) => ({ ...p, [attr.id]: e.target.value }))
                          }
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs bg-white"
                        >
                          <option value="">{attr.placeholder || 'Select option...'}</option>
                          {enabledOpts.map((o) => (
                            <option key={o.id} value={o.label}>
                              {o.label}
                            </option>
                          ))}
                        </select>
                      )}

                      {attr.type === 'multiple_select' && (
                        <div className="flex flex-wrap gap-1.5">
                          {enabledOpts.map((o) => {
                            const selectedList = Array.isArray(val) ? val : [];
                            const checked = selectedList.includes(o.label);
                            return (
                              <button
                                key={o.id}
                                type="button"
                                onClick={() =>
                                  setSimProdValues((p) => ({
                                    ...p,
                                    [attr.id]: checked
                                      ? selectedList.filter((x) => x !== o.label)
                                      : [...selectedList, o.label],
                                  }))
                                }
                                className={`px-2.5 py-1 rounded-md border text-xs cursor-pointer ${
                                  checked
                                    ? 'border-orange-500 bg-orange-50 text-orange-800 font-semibold'
                                    : 'border-slate-200 bg-white text-slate-600'
                                }`}
                              >
                                {o.label}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {attr.type === 'boolean' && (
                        <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(val)}
                            onChange={(e) =>
                              setSimProdValues((p) => ({ ...p, [attr.id]: e.target.checked }))
                            }
                          />
                          <span>Yes / Enabled</span>
                        </label>
                      )}

                      {(attr.type === 'text' ||
                        attr.type === 'reference' ||
                        attr.type === 'number' ||
                        attr.type === 'measurement' ||
                        attr.type === 'date') && (
                        <input
                          type={
                            attr.type === 'number' || attr.type === 'measurement'
                              ? 'number'
                              : attr.type === 'date'
                              ? 'date'
                              : 'text'
                          }
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            setSimProdValues((p) => ({ ...p, [attr.id]: e.target.value }))
                          }
                          placeholder={attr.placeholder}
                          className="w-full px-3 py-1.5 border border-slate-300 rounded-lg text-xs"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewTpl(null)}
                className="px-3.5 py-2 border border-slate-300 bg-white rounded-lg text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Close
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold cursor-pointer"
              >
                Validate & Save Mock Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmations & Safe-Delete Blocked */}
      <PlatformConfirmDialog
        open={Boolean(deleteAttrTarget)}
        title={`Delete Attribute "${deleteAttrTarget?.name.en}"?`}
        description="This attribute is not referenced by any Attribute Template or product and will be removed."
        confirmLabel="Delete Attribute"
        tone="danger"
        onCancel={() => setDeleteAttrTarget(null)}
        onConfirm={() => {
          if (!deleteAttrTarget) return;
          const res = deleteAttribute(deleteAttrTarget.id);
          if (res.ok) showToast(`Deleted Attribute "${deleteAttrTarget.name.en}"`);
          setDeleteAttrTarget(null);
        }}
      />

      <PlatformConfirmDialog
        open={Boolean(deleteTplTarget)}
        title={`Delete Attribute Template "${deleteTplTarget?.name}"?`}
        description="This Attribute Template has no linked Product Categories and will be removed."
        confirmLabel="Delete Template"
        tone="danger"
        onCancel={() => setDeleteTplTarget(null)}
        onConfirm={() => {
          if (!deleteTplTarget) return;
          const res = deleteAttributeTemplate(deleteTplTarget.id);
          if (res.ok) showToast(`Deleted Attribute Template "${deleteTplTarget.name}"`);
          setDeleteTplTarget(null);
        }}
      />

      <SafeDeleteBlockedDialog
        open={blockedDialog.open}
        title={blockedDialog.title}
        reason={blockedDialog.reason}
        onClose={() => setBlockedDialog({ open: false, title: '', reason: '' })}
        onDisableInstead={blockedDialog.onDisable}
        disableLabel={blockedDialog.disableLabel}
      />
    </div>
  );
};
