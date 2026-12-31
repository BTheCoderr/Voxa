import { useEffect, useMemo, useState } from 'react';

import { getRecentReviewedConversations } from '@/lib/db/conversations';
import { env } from '@/lib/env';
import { duePhrases } from '@/lib/phrases/phrasebook';
import { usePhrasebook } from '@/lib/phrases/usePhrasebook';
import { coachNotes } from '@/lib/practice/coachNotes';
import { buildLearnerCoachMemory } from '@/lib/progress/coachMemory';
import { coachSkillLabel } from '@/lib/progress/coachSkills';
import type { ApiLearningPath } from '@/lib/realtime/learningPath';
import { supabase } from '@/lib/supabase/client';

/** The notes sent with a practice when "Remember my practice" is on. Empty until there is something to say. */
export function useCoachNotes(userId: string | undefined, path: ApiLearningPath): string {
  const { phrases } = usePhrasebook();
  const [pattern, setPattern] = useState<Parameters<typeof coachNotes>[0]>({ focus: null, strength: null });

  useEffect(() => {
    if (!userId || !env.supabaseConfigured) return;
    let current = true;
    getRecentReviewedConversations(supabase, userId, path)
      .then((rows) => {
        if (!current) return;
        const { primaryFocus, strongestSkill } = buildLearnerCoachMemory(rows);
        setPattern({
          focus: primaryFocus && coachSkillLabel(primaryFocus),
          strength: strongestSkill && coachSkillLabel(strongestSkill),
        });
      })
      .catch((e: unknown) => console.warn('useCoachNotes', e));
    return () => {
      current = false;
    };
  }, [path, userId]);

  return useMemo(() => {
    const mine = phrases.filter((phrase) => phrase.path === path);
    const due = duePhrases(phrases, path);
    return coachNotes(pattern, due.length ? due : mine);
  }, [path, pattern, phrases]);
}
