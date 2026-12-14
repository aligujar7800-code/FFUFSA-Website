export const BUSINESS_PRODUCTS = [
  {
    id: 'storedude',
    toolKey: 'storedude',
    planIdentifier: 'storedude-pro',
    productIdentifier: 'storedude-cloud',
    name: 'StoreDude Cloud POS & ERP',
    shortName: 'StoreDude',
    referenceName: 'Wholesale Management System',
    shortDesc: 'POS billing, multi-branch stock & Khata credit ledger.',
    image: '/images/products/storedude.png',
    intro: 'Ring up sales, track stock across branches and see what each customer owes. Built for retail counters and wholesale stores.',
    workflows: [
      ['At the checkout counter', 'Scan a barcode, record cash or add the balance to a customer’s Khata. Print an 80 mm receipt in Urdu or English.'],
      ['When stock arrives', 'Record each lot with its cost and expiry date. Track stock by branch and convert between purchase and sale units.'],
      ['At the end of the day', 'Review branch sales in the central dashboard, check the cash book and reconcile supplier payments with the general ledger.'],
    ],
    category: 'Wholesale & Retail',
    categoryKey: 'retail',
    badge: 'Wholesale & Retail',
    priceUsd: 11,
    approxPkr: 3000,
    billingLabel: 'per month',
    dbLabel: 'storedude_user<id>',
    launchUrl: 'https://storedude.ffufsa.com',
    businessPlaceholder: 'e.g. Al-Madina Superstore',
    tagline: 'Multi-branch retail & wholesale cloud POS and accounting ERP.',
    description:
      'Built for retail stores, supermarkets, electronics shops, hardware dealers, and wholesale distributors. Includes FIFO lot costing, customer Khata credit ledgers, barcode scanning, bilingual Urdu/English thermal receipts, double-entry GAAP accounting, and 30-day Time Machine backups.',
    problemSolved:
      'Eliminates slow manual registers, multi-branch stock mismatches, unverified credit (Khata), and lost profit margins.',
    highlights: [
      'Isolated cloud database (storedude_user<id>)',
      'Multi-branch real-time inventory sync & central web dashboard',
      'FIFO batch costing, stock expiry alerts & unit conversions',
      'Customer Khata credit ledger & Urdu/English 80mm thermal receipts',
      'Double-entry general ledger, Cash Book & 30-day Time Machine backups',
    ],
    offlineNote:
      'Need single-PC billing with zero internet? StoreDude Desktop Edition also runs offline locally at zero monthly cost.',
    plans: [
      {
        id: 'standard',
        name: 'Standard',
        tag: 'Cloud Access',
        planIdentifier: 'storedude-pro',
        priceUsd: 11,
        approxPkr: 3000,
        billingLabel: 'per month',
        features: [
          'Isolated cloud database (storedude_user<id>)',
          'Multi-branch real-time inventory sync & FIFO batch costing',
          'Customer Khata credit ledger & Urdu/English 80mm receipts',
          'Double-entry general ledger, Cash Book & supplier payables',
          '30-day Time Machine backups & 1-click data export',
        ],
      },
    ],
    keywords: [
      'retail', 'pos', 'point of sale', 'shop', 'store', 'supermarket', 'mart', 'grocery', 'kirana',
      'wholesale', 'wholesale management', 'distribution', 'warehouse', 'inventory', 'stock', 'barcode',
      'receipt', 'thermal', 'khata', 'credit', 'ledger', 'accounting', 'gaap', 'fifo', 'multi branch',
      'branch', 'offline', 'desktop', 'electronics', 'hardware', 'garments', 'cosmetics', 'billing',
      'invoice', 'cashbook',
    ],
  },
  {
    id: 'nextchef',
    toolKey: 'nextchef',
    planIdentifier: 'nextchef-pro',
    productIdentifier: 'nextchef-cloud',
    name: 'NextChef Cloud OMS & KDS',
    shortName: 'NextChef',
    referenceName: 'Restaurant Management System',
    shortDesc: 'Dine-in tables, live kitchen display & rider dispatch.',
    image: '/images/products/nextchef.png',
    intro: 'Send orders from the counter to the kitchen, follow prep times and coordinate deliveries from one restaurant workspace.',
    workflows: [
      ['Take the order', 'Assign tables to waiters, split bills for a group or add a takeaway order to the queue.'],
      ['Run the kitchen', 'Send tickets straight to the kitchen display. Live timers help the team spot orders that have been waiting the longest.'],
      ['Hand off to a rider', 'Assign a delivery rider, track trip time and send customers automatic order updates on WhatsApp.'],
    ],
    category: 'Restaurant',
    categoryKey: 'restaurant',
    badge: 'Restaurant',
    priceUsd: 18,
    approxPkr: 5000,
    billingLabel: 'per month',
    dbLabel: 'nextchef_user<id>',
    launchUrl: 'https://nextchef.ffufsa.com',
    businessPlaceholder: 'e.g. Spice Route Kitchen',
    tagline: 'Cloud restaurant order management, live Kitchen Display System (KDS), and delivery dispatch.',
    description:
      'Engineered for fast food outlets, dine-in restaurants, cafes, bakeries, and cloud kitchens. Connects front-counter POS to live kitchen screens, interactive table layouts, takeaway queues, delivery rider tracking, and automated WhatsApp order status updates.',
    problemSolved:
      'Stops missed kitchen tickets, slow dine-in table turnover, delivery rider delays, and manual order errors.',
    highlights: [
      'Isolated cloud database (nextchef_user<id>)',
      'Live Kitchen Display System (KDS) with live prep timers',
      'Interactive dine-in table map, waiter assignment & split bills',
      'Takeaway queue & delivery rider dispatch with trip timing',
      'Automated customer WhatsApp alerts, 80mm KOTs & 30-day Time Machine',
    ],
    plans: [
      {
        id: 'standard',
        name: 'Standard',
        tag: 'Cloud Access',
        planIdentifier: 'nextchef-pro',
        priceUsd: 18,
        approxPkr: 5000,
        billingLabel: 'per month',
        features: [
          'Isolated cloud database (nextchef_user<id>)',
          'Live Kitchen Display System (KDS) with prep timers',
          'Interactive dine-in table map, waiter assignment & split bills',
          'Takeaway queue & delivery rider dispatch tracking',
          'Automated WhatsApp updates, 80mm KOTs & 30-day Time Machine',
        ],
      },
    ],
    keywords: [
      'restaurant', 'restaurant management', 'cafe', 'coffee', 'fast food', 'burger', 'pizza', 'bakery',
      'kitchen', 'cloud kitchen', 'ghost kitchen', 'kds', 'kitchen display', 'kot', 'dine in', 'table',
      'waiter', 'takeaway', 'delivery', 'rider', 'dispatch', 'whatsapp', 'food', 'hospitality', 'catering',
      'menu', 'pos', 'order',
    ],
  },
  {
    id: 'pharma',
    toolKey: 'pharma',
    planIdentifier: 'pharma-pro',
    productIdentifier: 'smartbiz-pharma',
    name: 'SmartBiz Pharma ERP & FBR POS',
    shortName: 'SmartBiz Pharma',
    referenceName: 'Pharmacy Management System',
    shortDesc: 'FIFO batch expiry radar & FBR fiscal invoicing.',
    image: '/images/products/pharma.svg',
    intro: 'Track medicine batches, spot upcoming expiries and issue FBR invoices at the pharmacy counter.',
    workflows: [
      ['Receive and track batches', 'Record stock by lot and monitor expiry windows at 90, 60 and 30 days. See which batches need attention first.'],
      ['Sell by pack, strip or tablet', 'Bill for the quantity sold, including loose tablets. Track remaining stock by batch and maintain Schedule-G registers.'],
      ['Issue a fiscal receipt', 'Submit the sale to FBR and print the returned QR code on the customer’s invoice.'],
    ],
    category: 'Pharmacy',
    categoryKey: 'pharmacy',
    badge: 'Pharmacy',
    priceUsd: 11,
    approxPkr: 3000,
    billingLabel: 'per month',
    dbLabel: 'pharma_user<id>',
    launchUrl: 'https://pharma.ffufsa.com',
    businessPlaceholder: 'e.g. CarePlus Pharmacy',
    tagline: 'Clinical pharmacy management, FIFO batch expiry radar, and real-time FBR fiscal invoicing.',
    description:
      'Purpose-built for retail pharmacies, medical stores, hospital dispensaries, and pharmaceutical distributors. Prevents dead-stock expiry losses with automated FIFO batch rotation, handles loose tablet/strip/pack fractional billing, drug interaction checks, Schedule-G narcotics registers, and live FBR QR invoicing.',
    problemSolved:
      'Prevents expired medicine losses, regulatory compliance gaps, narcotics audit errors, and manual FBR invoice submission.',
    highlights: [
      'Isolated clinical database (pharma_user<id>)',
      'Automated FIFO batch expiry tracking & 90/60/30-day expiry radar',
      'Live FBR fiscal invoice submission with instant QR code printing',
      'Fractional billing across loose tablets, strips, boxes & packs',
      'Schedule-G narcotics register, drug checks & 30-day Time Machine',
    ],
    plans: [
      {
        id: 'standard',
        name: 'Standard',
        tag: 'Cloud Access',
        planIdentifier: 'pharma-pro',
        priceUsd: 11,
        approxPkr: 3000,
        billingLabel: 'per month',
        features: [
          'Isolated clinical database (pharma_user<id>)',
          'Automated FIFO batch rotation & 90/60/30-day expiry radar',
          'Live FBR fiscal invoice submission with QR printing',
          'Fractional billing across loose tablets, strips & boxes',
          'Schedule-G register, interaction checks & 30-day Time Machine',
        ],
      },
    ],
    keywords: [
      'pharmacy', 'pharmacy management', 'medical', 'medical store', 'chemist', 'medicine', 'drug',
      'clinical', 'hospital', 'dispensary', 'clinic', 'healthcare', 'fbr', 'fiscal', 'qr', 'tax',
      'expiry', 'batch', 'lot', 'tablet', 'strip', 'pack', 'narcotics', 'schedule g', 'prescription',
      'interaction', 'pos', 'erp',
    ],
  },
  {
    id: 'weaving',
    toolKey: 'weaving',
    planIdentifier: 'weavemaster-pro',
    productIdentifier: 'weavemaster-erp',
    name: 'WeaveMaster Textile Cloud ERP',
    shortName: 'WeaveMaster',
    referenceName: 'Textile & Weaving Management System',
    shortDesc: 'Loom efficiency, beam sizing & mill accounting.',
    image: '/images/products/weaving.png',
    intro: 'Follow yarn from purchase to fabric dispatch. See how each loom performs and keep mill accounts tied to production.',
    workflows: [
      ['Prepare the yarn', 'Track yarn purchases and stock through warping and sizing. Allocate beams to looms before the shift starts.'],
      ['Compare loom shifts', 'Review RPM, pick counts and efficiency by shift to identify looms that need attention.'],
      ['Inspect and dispatch fabric', 'Record grey fabric inspections by Than, check tare weights and prepare Paki Parchi slips for dispatch.'],
    ],
    category: 'Textile & Weaving',
    categoryKey: 'textile',
    badge: 'Textile & Weaving',
    priceUsd: 54,
    approxPkr: 15000,
    billingLabel: 'per month',
    dbLabel: 'weavemaster_user<id>',
    launchUrl: 'https://weaving.ffufsa.com',
    businessPlaceholder: 'e.g. Crescent Weaving Mills',
    tagline: 'Multi-tenant textile mill & loom shed ERP from raw yarn purchase to grey fabric dispatch.',
    description:
      'Specialized industrial ERP for weaving mills, sizing plants, and textile factories. Tracks shift-by-shift loom RPM, pick counts, efficiency percentages, yarn sizing & warping beams, Than-wise grey fabric inspection, tare audits, Paki Parchi slips, and double-entry mill accounting.',
    problemSolved:
      'Eliminates loom downtime blind spots, yarn shrinkage discrepancies, beam inventory chaos, and manual Paki Parchi ledgers.',
    highlights: [
      'Dedicated isolated mill database (weavemaster_user<id>)',
      'Shift-by-shift loom shed RPM, pick counter & efficiency analytics',
      'Yarn inventory, warping, sizing sets & beam allocation tracking',
      'Than-wise grey fabric inspection, tare audits & Paki Parchi dispatch',
      'Full chart of accounts, party ledgers & 30-day Time Machine backups',
    ],
    plans: [
      {
        id: 'standard',
        name: 'Standard',
        tag: 'Cloud Access',
        planIdentifier: 'weavemaster-pro',
        priceUsd: 54,
        approxPkr: 15000,
        billingLabel: 'per month',
        features: [
          'Dedicated isolated mill database (weavemaster_user<id>)',
          'Shift-by-shift loom RPM, pick counts & efficiency analytics',
          'Yarn inventory, warping, sizing sets & beam allocation',
          'Than-wise grey fabric inspection, tare audits & Paki Parchi',
          'Chart of accounts, party ledgers & 30-day Time Machine backups',
        ],
      },
    ],
    keywords: [
      'textile', 'weaving', 'weaving management', 'loom', 'looms', 'shed', 'yarn', 'fabric', 'grey fabric',
      'mill', 'mills', 'factory', 'manufacturing', 'production', 'sizing', 'warping', 'beam', 'than',
      'parchi', 'paki parchi', 'pick', 'rpm', 'efficiency', 'tare', 'godown', 'industrial', 'erp',
      'spinning', 'cotton',
    ],
  },
];

export const PRODUCT_CATEGORIES = [
  { key: 'all', label: 'All Systems' },
  { key: 'retail', label: 'Wholesale & Retail' },
  { key: 'restaurant', label: 'Restaurant' },
  { key: 'pharmacy', label: 'Pharmacy' },
  { key: 'textile', label: 'Textile & Weaving' },
];

export function matchProductsByRequirement(query, products = BUSINESS_PRODUCTS) {
  const clean = String(query || '').trim().toLowerCase();
  if (!clean) {
    return products.map((p) => ({ product: p, score: 0, matchedTerms: [] }));
  }

  const tokens = clean.split(/[\s,./;:+&]+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) {
    return products.map((p) => ({ product: p, score: 0, matchedTerms: [] }));
  }

  return products
    .map((product) => {
      let score = 0;
      const matchedSet = new Set();
      const haystackTitle = `${product.name} ${product.shortName} ${product.referenceName} ${product.category}`.toLowerCase();
      const haystackDesc = `${product.shortDesc} ${product.tagline} ${product.description} ${product.problemSolved} ${product.highlights.join(' ')}`.toLowerCase();
      const keywords = product.keywords;

      if (haystackTitle.includes(clean)) {
        score += 40;
        matchedSet.add(clean);
      }

      for (const kw of keywords) {
        if (clean.includes(kw)) {
          score += kw.includes(' ') ? 25 : 18;
          matchedSet.add(kw);
        }
      }

      for (const tok of tokens) {
        if (haystackTitle.includes(tok)) {
          score += 16;
          matchedSet.add(tok);
        }
        for (const kw of keywords) {
          if (kw === tok) {
            score += 14;
            matchedSet.add(kw);
          } else if (kw.includes(tok) || (tok.length >= 4 && tok.includes(kw))) {
            score += 8;
            matchedSet.add(kw);
          }
        }
        if (haystackDesc.includes(tok)) {
          score += 6;
          matchedSet.add(tok);
        }
      }

      return {
        product,
        score,
        matchedTerms: Array.from(matchedSet).slice(0, 5),
      };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);
}
