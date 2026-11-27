import { useEffect, useState } from 'react';
import { extraOptions as defaultExtraOptions } from '../lib/product-options';
import { getCampaign } from '../services/Services';

const inactive = { campaign: null, extraOptions: defaultExtraOptions, ready: false };

export function useCampaign() {
  const [status, setStatus] = useState(inactive);

  useEffect(() => {
    let request;
    let refresh;
    let expiry;

    const load = async () => {
      clearTimeout(refresh);
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const started = performance.now();
      try {
        const data = await getCampaign(controller.signal);
        if (controller.signal.aborted) return;
        clearTimeout(expiry);
        const remaining = data.nextBoundaryMs === null
          ? Infinity
          : Math.max(0, data.nextBoundaryMs - data.serverTimeMs - (performance.now() - started));
        const campaign = remaining > 0 ? data.campaign : null;
        const hasExtraOptions = Object.keys(data.extraOptions || {}).length > 0;
        setStatus(previous => ({
          ...data, campaign, ready: true,
          extraOptions: hasExtraOptions ? data.extraOptions : previous.extraOptions,
        }));
        if (campaign && Number.isFinite(remaining)) {
          expiry = setTimeout(() => setStatus(previous => ({ ...previous, campaign: null })), remaining);
        }
        refresh = setTimeout(load, Math.max(250, Math.min(remaining, 20_000)));
      } catch {
        if (controller.signal.aborted) return;
        clearTimeout(expiry);
        setStatus(previous => ({ ...previous, campaign: null, ready: true }));
        refresh = setTimeout(load, 10_000);
      }
    };

    const onVisible = () => {
      if (!document.hidden) load();
    };
    load();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', load);
    return () => {
      request?.abort();
      clearTimeout(refresh);
      clearTimeout(expiry);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', load);
    };
  }, []);

  return status;
}

