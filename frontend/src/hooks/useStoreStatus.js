import { useEffect, useState } from 'react';
import { getStoreHoursLabel, getStoreStatusMessage, isStoreOpen } from '../lib/store-hours';

export function useStoreStatus() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => {
      setNow(new Date());
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const storeOpen = isStoreOpen(now);

  return {
    now,
    storeOpen,
    hoursLabel: getStoreHoursLabel(now),
    statusMessage: getStoreStatusMessage(now),
  };
}
