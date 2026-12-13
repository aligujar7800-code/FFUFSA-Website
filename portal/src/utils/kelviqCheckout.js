import { open as openKelviqModal } from '@kelviq/js-checkout';

export async function startKelviqCheckout({
  planIdentifier,
  chargePeriod = 'MONTHLY',
  businessName = '',
  uiMode = 'embedded',
  theme = 'dark',
  onSuccess,
  onClose,
  onError,
}) {
  const res = await fetch('/api/kelviq/checkout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      planIdentifier,
      chargePeriod,
      businessName,
      uiMode,
    }),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success || !data?.checkoutUrl) {
    throw new Error(data?.error || 'Failed to initialize Kelviq checkout.');
  }

  if (uiMode === 'hosted') {
    window.location.href = data.checkoutUrl;
    return data;
  }

  try {
    const handle = openKelviqModal({
      url: data.checkoutUrl,
      theme,
      size: 'md',
      onSuccess: async (orderPayload) => {
        try {
          handle?.close?.();
        } catch {}
        const statusData = await pollKelviqOrder(data.orderNumber, 6, 1000).catch(() => null);
        if (onSuccess) {
          onSuccess({
            ...data,
            kelviqOrder: orderPayload,
            statusData,
          });
        }
      },
      onClose: () => {
        if (onClose) onClose(data);
      },
      onError: (errPayload) => {
        if (onError) {
          onError(new Error(errPayload?.message || 'Checkout session could not be loaded.'));
        }
      },
    });
  } catch {
    window.location.href = data.checkoutUrl;
  }

  return data;
}

export async function pollKelviqOrder(orderNumber, maxAttempts = 5, delayMs = 1200) {
  let lastData = null;
  for (let i = 0; i < maxAttempts; i += 1) {
    const res = await fetch(`/api/kelviq/session-status/${encodeURIComponent(orderNumber)}`, {
      credentials: 'include',
    });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.success) {
      lastData = data;
      if (data.isCompleted) return data;
    }
    if (i < maxAttempts - 1) {
      await new Promise((r) => setTimeout(r, delayMs));
    }
  }
  return lastData;
}

export async function fetchMyKelviqAccess() {
  const res = await fetch('/api/kelviq/my-access', {
    credentials: 'include',
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || 'Failed to load subscription access.');
  }
  return data;
}

export async function openKelviqPortal() {
  const res = await fetch('/api/kelviq/portal', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.success || !data?.portalUrl) {
    throw new Error(data?.error || 'Billing portal is not available yet.');
  }
  window.open(data.portalUrl, '_blank', 'noopener,noreferrer');
  return data;
}
