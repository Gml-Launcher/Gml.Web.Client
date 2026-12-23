import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { LauncherBuildRequirements } from '@/shared/api/contracts';
import { integrationService } from '@/shared/services/IntegrationService';

const storageKey = 'gml:launcher-build-warning:accepted';
let acceptedInMemory = false;

function isAccepted() {
  if (acceptedInMemory) return true;
  try {
    return localStorage.getItem(storageKey) === 'true';
  } catch {
    return false;
  }
}

export function useBuildRequirements() {
  const [stage, setStage] = useState<'closed' | 'checking' | 'wizard' | LauncherBuildRequirements>(
    'closed',
  );
  const pending = useRef<AbortController | null>(null);
  useEffect(() => () => pending.current?.abort(), []);

  function acceptWarning() {
    try {
      localStorage.setItem(storageKey, 'true');
    } catch {
      acceptedInMemory = true;
    }
    setStage('wizard');
  }

  async function onOpenChange(open: boolean) {
    if (!open) {
      pending.current?.abort();
      pending.current = null;
      setStage('closed');
      return;
    }
    if (pending.current || stage !== 'closed') return;
    if (isAccepted()) {
      setStage('wizard');
      return;
    }

    const controller = new AbortController();
    pending.current = controller;
    setStage('checking');
    try {
      const result = await integrationService.getLauncherBuildRequirements(controller.signal);
      if (controller.signal.aborted) return;
      if (
        typeof result?.shouldWarn !== 'boolean' ||
        !result.metrics ||
        !result.thresholds ||
        !Array.isArray(result.reasons)
      ) {
        throw new Error('Invalid launcher build requirements');
      }
      setStage(result.shouldWarn && !isAccepted() ? result : 'wizard');
    } catch {
      if (controller.signal.aborted) return;
      toast.error('Не удалось проверить ресурсы сервера.');
      setStage('wizard');
    } finally {
      if (pending.current === controller) pending.current = null;
    }
  }

  return {
    open: stage !== 'closed' && stage !== 'checking',
    checking: stage === 'checking',
    warning: typeof stage === 'object' ? stage : null,
    onOpenChange,
    acceptWarning,
  };
}
