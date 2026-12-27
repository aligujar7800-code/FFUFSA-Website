// kelviq.config.ts — unified pricing-as-code for the shared `Azan` Kelviq organization
// (AI Creator Studio + FFUFSA Business Systems: StoreDude, NextChef, SmartBiz Pharma, WeaveMaster).
// Kept identical with `TOOLS SYS/kelviq.config.ts` so `npx kelviq push` from either repo preserves all 5 products.
import { product, feature, plan } from '@kelviq/cli/config';

// =============================================================================
// Products — AI Creator Studio (aitoolssystem)
// =============================================================================

export const aiCreatorStudio = product({
  identifier: 'ai-creator-studio',
  name: 'AI Creator Studio',
  taxCode: 'saas',
  description: 'AI video script, hook, neural voiceover, and faceless video studio.',
});

// =============================================================================
// Products — FFUFSA Business Systems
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
// Features — AI Creator Studio
// =============================================================================

export const studioCredits = feature({
  identifier: 'studio-credits',
  name: 'Studio credits',
  type: 'METER',
  featureDetails: {
    featureSubType: 'PRE_AGGREGATED_USAGE',
    units: { singular: 'credit', plural: 'credits' },
  },
});

export const maxScriptWords = feature({
  identifier: 'max-script-words',
  name: 'Max script words',
  type: 'CUSTOMIZABLE',
  featureDetails: {
    units: { singular: 'word', plural: 'words' },
  },
});

export const fourKPrompts = feature({
  identifier: '4k-prompts',
  name: '4K scene prompts',
  type: 'BOOLEAN',
});

export const multilingualDubbing = feature({
  identifier: 'multilingual-dubbing',
  name: 'Multilingual dubbing',
  type: 'BOOLEAN',
});

export const voiceCloning = feature({
  identifier: 'voice-cloning',
  name: 'Custom voice cloning',
  type: 'BOOLEAN',
});

export const teamSeats = feature({
  identifier: 'team-seats',
  name: 'Team workspace seats',
  type: 'CUSTOMIZABLE',
  featureDetails: {
    units: { singular: 'seat', plural: 'seats' },
  },
});

// =============================================================================
// Features — FFUFSA Business Systems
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

// =============================================================================
// Plans — AI Creator Studio
// =============================================================================

export const studioStarter = plan({
  identifier: 'studio-starter',
  name: 'Starter',
  product: 'ai-creator-studio',
  description: 'Essential AI creation tools for solo creators starting a new channel.',
  entitlements: [
    { feature: 'studio-credits', value: 120, reset: 'EVERY_MONTH', hardLimit: true },
    { feature: 'max-script-words', value: 800 },
  ],
  prices: [
    {
      priceType: 'FREE',
      currency: 'USD',
      freeTrial: false,
      trialPeriod: 0,
      enabled: true,
      taxBehavior: 'EXCLUSIVE',
    },
  ],
});

export const studioPro = plan({
  identifier: 'studio-pro',
  name: 'Creator Pro',
  product: 'ai-creator-studio',
  description: 'Complete production engine for active YouTubers & faceless channels.',
  entitlements: [
    { feature: 'studio-credits', value: 1500, reset: 'EVERY_MONTH', hardLimit: true },
    { feature: 'max-script-words', hasUnlimitedUsage: true },
    { feature: '4k-prompts', value: true },
    { feature: 'multilingual-dubbing', value: true },
  ],
  prices: [
    {
      priceType: 'PAID',
      currency: 'USD',
      freeTrial: true,
      trialPeriod: 7,
      enabled: true,
      taxBehavior: 'EXCLUSIVE',
      chargeCatalogPrice: [
        {
          feature: null,
          priceModel: 'FLAT',
          paymentType: 'ADVANCE_COMMITMENT',
          reset: 'NEVER',
          charges: [
            { chargePeriod: 'MONTHLY', priceData: { amount: 19 } },
            { chargePeriod: 'YEARLY', priceData: { amount: 180 } },
          ],
        },
      ],
    },
  ],
});

export const studioAgency = plan({
  identifier: 'studio-agency',
  name: 'Studio Agency',
  product: 'ai-creator-studio',
  description: 'High-throughput generation engine built for content agencies & media teams.',
  entitlements: [
    { feature: 'studio-credits', value: 6000, reset: 'EVERY_MONTH', hardLimit: true },
    { feature: 'max-script-words', hasUnlimitedUsage: true },
    { feature: '4k-prompts', value: true },
    { feature: 'multilingual-dubbing', value: true },
    { feature: 'voice-cloning', value: true },
    { feature: 'team-seats', value: 5 },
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
          charges: [
            { chargePeriod: 'MONTHLY', priceData: { amount: 49 } },
            { chargePeriod: 'YEARLY', priceData: { amount: 468 } },
          ],
        },
      ],
    },
  ],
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
