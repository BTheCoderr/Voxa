import { useEffect } from 'react';

import { readPlan, type PrepPlan } from '@/lib/prepare/plan';
import { setEventDay } from '@/lib/reminders/reminders';
import { createOwnedStore } from '@/lib/storage/ownedStore';

export const planStore = createOwnedStore<PrepPlan | null>('prepare', null, readPlan);

export function usePrepPlan(): PrepPlan | null {
  const plan = planStore.use();
  const day = plan && !plan.outcome ? plan.date : null;
  useEffect(() => {
    void setEventDay(day);
  }, [day]);
  return plan;
}
