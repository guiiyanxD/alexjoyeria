'use client';

import type {
  StoreSettingsDto,
  UpdateStoreSettingsInput,
} from '@alex-joyeria/shared-schemas';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest, ApiClientError } from '@/lib/api-client';
import { useAuth } from '@/lib/auth-context';

export function parseStrictNumber(raw: string): number {
  const trimmed = raw.trim();
  if (!trimmed) return Number.NaN;
  return Number(trimmed);
}

export function useStoreSettings(loadErrorMessage: string) {
  const { refreshOperationalSettings } = useAuth();
  const [settings, setSettings] = useState<StoreSettingsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await apiRequest<StoreSettingsDto>('/settings');
      setSettings(res.data);
    } catch (error) {
      setLoadError(
        error instanceof ApiClientError ? error.message : loadErrorMessage,
      );
    } finally {
      setLoading(false);
    }
  }, [loadErrorMessage]);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const patchSettings = useCallback(
    async (payload: UpdateStoreSettingsInput): Promise<StoreSettingsDto> => {
      const res = await apiRequest<StoreSettingsDto>('/settings', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      setSettings(res.data);
      await refreshOperationalSettings();
      return res.data;
    },
    [refreshOperationalSettings],
  );

  const savePartialSettings = useCallback(
    async (
      payload: UpdateStoreSettingsInput,
      successFeedback: string,
      fallbackErrorMessage: string,
    ): Promise<StoreSettingsDto | null> => {
      setSaving(true);
      setSubmitError(null);
      setSuccessMsg(null);
      try {
        const updated = await patchSettings(payload);
        setSuccessMsg(successFeedback);
        return updated;
      } catch (error) {
        setSubmitError(
          error instanceof ApiClientError ? error.message : fallbackErrorMessage,
        );
        return null;
      } finally {
        setSaving(false);
      }
    },
    [patchSettings],
  );

  return {
    settings,
    loading,
    loadError,
    saving,
    submitError,
    setSubmitError,
    successMsg,
    setSuccessMsg,
    loadSettings,
    patchSettings,
    savePartialSettings,
  };
}
