// kelviq.config.ts — pricing-as-code for FFUFSA Kelviq organization (Sandbox / Production).
// Preview diff with `npx kelviq push --dry-run`.
import { product, feature, plan } from '@kelviq/cli/config';

// =============================================================================
// Products
// =============================================================================

export const storeDudeCloud = product({
  identifier: 'storedude-cloud',
  name: 'StoreDude Cloud',
  taxCode: 'saas',
  description: 'Multi-branch retail POS, FIFO inventory, and cloud accounting ERP.',
});

export const nextChefCloud = product({
  identifier: 'nextchef-cloud',
  name: 'NextChef Cloud',
  taxCode: 'saas',
  description: 'Cloud restaurant order management, live KDS, and POS platform.',
});

export const smartBizPharma = product({
  identifier: 'smartbiz-pharma',
  name: 'SmartBiz Pharma',
  taxCode: 'saas',
  description: 'Clinical pharmacy ERP, FBR POS, and batch expiry management.',
});

export const weaveMasterErp = product({
  identifier: 'weavemaster-erp',
  name: 'WeaveMaster ERP',
  taxCode: 'saas',
  description: 'Isolated multi-tenant textile mill & loom shed cloud ERP.',
});

// =============================================================================
// Features
// =============================================================================

export const storeDudeCloudAccess = feature({
  identifier: 'storedude-cloud-access',
  name: 'StoreDude Cloud POS & ERP access',
  type: 'BOOLEAN',
});

export const nextChefCloudAccess = feature({
  identifier: 'nextchef-cloud-access',
  name: 'NextChef Cloud OMS & POS access',
  type: 'BOOLEAN',
});

export const pharmaCloudAccess = feature({
  identifier: 'pharma-cloud-access',
  name: 'SmartBiz Pharma Cloud access',
  type: 'BOOLEAN',
});

export const weaveMasterCloudAccess = feature({
  identifier: 'weavemaster-cloud-access',
  name: 'WeaveMaster Textile ERP access',
  type: 'BOOLEAN',
});

export const timeMachineDays = feature({
  identifier: 'time-machine-days',
  name: 'Time Machine backup retention (days)',
  type: 'CUSTOMIZABLE',
  featureDetails: {
    units: { singular: 'day', plural: 'days' },
  },
});

// =============================================================================
// Plans — FFUFSA Business Systems
// =============================================================================

export const storeDudePro = plan({
  identifier: 'storedude-pro',
  name: 'StoreDude Cloud Pro',
  product: 'storedude-cloud',
  description: 'Multi-branch StoreDude Cloud POS, inventory & accounting ($11/mo · ~3,000 PKR).',
  entitlements: [
    { feature: 'storedude-cloud-access', value: true },
    { feature: 'time-machine-days', value: 30 },
  ],
  prices: [
    {
      priceType: 'PAID',
      currency: 'USD',
      freeTrial: false,
      trialPeriod: 0,
      enabled: true,
      taxBehavior: 'EXCLUSIVE',
      chargeCatalogPrice: [
        {
          feature: null,
          priceModel: 'FLAT',
          paymentType: 'ADVANCE_COMMITMENT',
          reset: 'NEVER',
          charges: [{ chargePeriod: 'MONTHLY', priceData: { amount: 11 } }],
        },
      ],
    },
  ],
});

export const nextChefPro = plan({
  identifier: 'nextchef-pro',
  name: 'NextChef Cloud Pro',
  product: 'nextchef-cloud',
  description: 'Dedicated NextChef restaurant OMS, KDS & POS ($18/mo · ~5,000 PKR).',
  entitlements: [
    { feature: 'nextchef-cloud-access', value: true },
    { feature: 'time-machine-days', value: 30 },
  ],
  prices: [
    {
      priceType: 'PAID',
      currency: 'USD',
      freeTrial: false,
      trialPeriod: 0,
      enabled: true,
      taxBehavior: 'EXCLUSIVE',
      chargeCatalogPrice: [
        {
          feature: null,
          priceModel: 'FLAT',
          paymentType: 'ADVANCE_COMMITMENT',
          reset: 'NEVER',
          charges: [{ chargePeriod: 'MONTHLY', priceData: { amount: 18 } }],
        },
      ],
    },
  ],
});

export const pharmaPro = plan({
  identifier: 'pharma-pro',
  name: 'SmartBiz Pharma Cloud',
  product: 'smartbiz-pharma',
  description: 'Dedicated clinical pharmacy ERP & FBR POS ($11/mo · ~3,000 PKR).',
  entitlements: [
    { feature: 'pharma-cloud-access', value: true },
    { feature: 'time-machine-days', value: 30 },
  ],
  prices: [
    {
      priceType: 'PAID',
      currency: 'USD',
      freeTrial: false,
      trialPeriod: 0,
      enabled: true,
      taxBehavior: 'EXCLUSIVE',
      chargeCatalogPrice: [
        {
          feature: null,
          priceModel: 'FLAT',
          paymentType: 'ADVANCE_COMMITMENT',
          reset: 'NEVER',
          charges: [{ chargePeriod: 'MONTHLY', priceData: { amount: 11 } }],
        },
      ],
    },
  ],
});

export const weaveMasterPro = plan({
  identifier: 'weavemaster-pro',
  name: 'WeaveMaster Textile ERP',
  product: 'weavemaster-erp',
  description: 'Isolated multi-tenant textile mill & loom shed ERP ($54/mo · ~15,000 PKR).',
  entitlements: [
    { feature: 'weavemaster-cloud-access', value: true },
    { feature: 'time-machine-days', value: 30 },
  ],
  prices: [
    {
      priceType: 'PAID',
      currency: 'USD',
      freeTrial: false,
      trialPeriod: 0,
      enabled: true,
      taxBehavior: 'EXCLUSIVE',
      chargeCatalogPrice: [
        {
          feature: null,
          priceModel: 'FLAT',
          paymentType: 'ADVANCE_COMMITMENT',
          reset: 'NEVER',
          charges: [{ chargePeriod: 'MONTHLY', priceData: { amount: 54 } }],
        },
      ],
    },
  ],
});
