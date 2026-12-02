'use client';

import {
  DEFAULT_WHATSAPP_RESERVATION_TEMPLATE,
  MAX_WHATSAPP_TEMPLATE_LENGTH,
  WHATSAPP_TEMPLATE_PLACEHOLDERS,
  formatCurrencyDisplay,
  formatWhatsappPhoneDisplay,
  normalizeWhatsappPhone,
  renderWhatsappReservationMessage,
  updateWhatsappSettingsSchema,
  type StoreSettingsDto,
  type UpdateStoreSettingsInput,
} from '@alex-joyeria/shared-schemas';
import { MessageCircle, RotateCcw, Save, X } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ApiClientError } from '@/lib/api-client';

type WhatsappFieldErrors = {
  whatsappPhone?: string;
  whatsappMessageTemplate?: string;
};

interface WhatsappSettingsCardProps {
  settings: StoreSettingsDto;
  onSave: (payload: UpdateStoreSettingsInput) => Promise<StoreSettingsDto>;
}

export function WhatsappSettingsCard({
  settings,
  onSave,
}: WhatsappSettingsCardProps) {
  const [whatsappPhone, setWhatsappPhone] = useState(() =>
    formatWhatsappPhoneDisplay(settings.whatsappPhone),
  );
  const [whatsappTemplate, setWhatsappTemplate] = useState(
    () =>
      settings.whatsappMessageTemplate ?? DEFAULT_WHATSAPP_RESERVATION_TEMPLATE,
  );
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<WhatsappFieldErrors>({});
  const templateTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleInsertPlaceholder = (token: string) => {
    const el = templateTextareaRef.current;
    if (fieldErrors.whatsappMessageTemplate) {
      setFieldErrors((prev) => ({
        ...prev,
        whatsappMessageTemplate: undefined,
      }));
    }
    if (!el) {
      setWhatsappTemplate((prev) => `${prev}${prev ? ' ' : ''}${token}`);
      return;
    }
    const start = el.selectionStart ?? whatsappTemplate.length;
    const end = el.selectionEnd ?? whatsappTemplate.length;
    const nextValue =
      whatsappTemplate.slice(0, start) + token + whatsappTemplate.slice(end);
    setWhatsappTemplate(nextValue.slice(0, MAX_WHATSAPP_TEMPLATE_LENGTH));
    requestAnimationFrame(() => {
      el.focus();
      const caret = Math.min(
        start + token.length,
        MAX_WHATSAPP_TEMPLATE_LENGTH,
      );
      el.setSelectionRange(caret, caret);
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setSuccessMsg(null);
    setFieldErrors({});

    const parsed = updateWhatsappSettingsSchema.safeParse({
      whatsappPhone,
      whatsappMessageTemplate: whatsappTemplate,
    });

    if (!parsed.success) {
      const nextErrors: WhatsappFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'whatsappPhone' && !nextErrors.whatsappPhone) {
          nextErrors.whatsappPhone = issue.message;
        }
        if (
          field === 'whatsappMessageTemplate' &&
          !nextErrors.whatsappMessageTemplate
        ) {
          nextErrors.whatsappMessageTemplate = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setSubmitError(
        parsed.error.issues[0]?.message ??
          'Revisa los datos del canal de WhatsApp',
      );
      return;
    }

    setSaving(true);
    try {
      const updated = await onSave(parsed.data);
      const formattedPhone = formatWhatsappPhoneDisplay(updated.whatsappPhone);
      setWhatsappPhone(formattedPhone);
      setWhatsappTemplate(
        updated.whatsappMessageTemplate ??
          DEFAULT_WHATSAPP_RESERVATION_TEMPLATE,
      );
      setSuccessMsg(
        formattedPhone
          ? `Canal de reservas vinculado a ${formattedPhone}.`
          : 'Configuración de WhatsApp guardada. El catálogo usará el enlace genérico sin número fijo.',
      );
    } catch (error) {
      setSubmitError(
        error instanceof ApiClientError
          ? error.message
          : 'No se pudo guardar la configuración de WhatsApp',
      );
    } finally {
      setSaving(false);
    }
  };

  const savedPhoneLabel = formatWhatsappPhoneDisplay(settings.whatsappPhone);
  const normalizedDraftPhone = normalizeWhatsappPhone(whatsappPhone);
  const previewMessage = renderWhatsappReservationMessage(whatsappTemplate, {
    storeName: settings.storeName,
    jewelName: 'Anillo Solitario Oro 18K',
    sku: 'JOY-0001',
    price: formatCurrencyDisplay(
      450,
      settings.currencySymbol,
      settings.displayDecimals,
    ),
    material: 'Oro 18K',
    category: 'Anillos',
    weight: '4.5 g',
  });

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-brand-gold/35 bg-accent-surface text-primary">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-foreground">
                Canal de Reservas por WhatsApp
              </h2>
              <p className="text-xs text-muted-foreground">
                Número y mensaje prellenado al presionar «Reservar» en el
                detalle de una joya en el catálogo público.
              </p>
            </div>
          </div>
          {savedPhoneLabel ? (
            <Badge tone="success" className="tabular-nums">
              Vinculado: {savedPhoneLabel}
            </Badge>
          ) : (
            <Badge tone="warning">Sin número (enlace genérico activo)</Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="space-y-5"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="ops-whatsapp-phone">
              Número de celular de WhatsApp (opcional)
            </Label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Input
                id="ops-whatsapp-phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="+591 71234567"
                aria-invalid={Boolean(fieldErrors.whatsappPhone)}
                aria-describedby={
                  fieldErrors.whatsappPhone
                    ? 'ops-whatsapp-phone-help ops-whatsapp-phone-error'
                    : 'ops-whatsapp-phone-help'
                }
                value={whatsappPhone}
                onChange={(e) => {
                  setWhatsappPhone(e.target.value);
                  if (fieldErrors.whatsappPhone) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      whatsappPhone: undefined,
                    }));
                  }
                }}
                className="tabular-nums"
              />
              {whatsappPhone.trim().length > 0 ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="shrink-0"
                  onClick={() => {
                    setWhatsappPhone('');
                    setFieldErrors((prev) => ({
                      ...prev,
                      whatsappPhone: undefined,
                    }));
                  }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                  Quitar número
                </Button>
              ) : null}
            </div>
            <p
              id="ops-whatsapp-phone-help"
              className="text-xs text-muted-foreground"
            >
              Incluye el código de país (ej.{' '}
              <span className="font-medium text-foreground">+591 71234567</span>
              ). Si queda vacío, el catálogo abrirá WhatsApp con el mensaje y
              referencia SKU sin destinatario fijo.
            </p>
            {fieldErrors.whatsappPhone ? (
              <p
                id="ops-whatsapp-phone-error"
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {fieldErrors.whatsappPhone}
              </p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="ops-whatsapp-template">
                Plantilla del mensaje de reserva
              </Label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => {
                  setWhatsappTemplate(DEFAULT_WHATSAPP_RESERVATION_TEMPLATE);
                  setFieldErrors((prev) => ({
                    ...prev,
                    whatsappMessageTemplate: undefined,
                  }));
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Restaurar plantilla
              </Button>
            </div>

            <Textarea
              ref={templateTextareaRef}
              id="ops-whatsapp-template"
              rows={3}
              maxLength={MAX_WHATSAPP_TEMPLATE_LENGTH}
              aria-invalid={Boolean(fieldErrors.whatsappMessageTemplate)}
              aria-describedby={
                fieldErrors.whatsappMessageTemplate
                  ? 'ops-whatsapp-template-help ops-whatsapp-template-error'
                  : 'ops-whatsapp-template-help'
              }
              value={whatsappTemplate}
              onChange={(e) => {
                setWhatsappTemplate(e.target.value);
                if (fieldErrors.whatsappMessageTemplate) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    whatsappMessageTemplate: undefined,
                  }));
                }
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span id="ops-whatsapp-template-help">
                Haz clic en una variable para insertarla en el mensaje:
              </span>
              <span className="tabular-nums">
                {whatsappTemplate.trim().length}/{MAX_WHATSAPP_TEMPLATE_LENGTH}
              </span>
            </div>

            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Variables disponibles para la plantilla de WhatsApp"
            >
              {WHATSAPP_TEMPLATE_PLACEHOLDERS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleInsertPlaceholder(item.key)}
                  className="group inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-3 py-1 text-xs font-medium text-foreground transition-colors hover:border-brand-gold/60 hover:bg-accent-surface hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background md:min-h-[32px]"
                >
                  <span className="font-mono text-primary group-hover:text-accent-foreground">
                    {item.key}
                  </span>
                  <span className="text-muted-foreground group-hover:text-accent-foreground">
                    · {item.label}
                  </span>
                </button>
              ))}
            </div>

            {fieldErrors.whatsappMessageTemplate ? (
              <p
                id="ops-whatsapp-template-error"
                role="alert"
                className="text-xs font-medium text-destructive"
              >
                {fieldErrors.whatsappMessageTemplate}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5 rounded-lg border border-border bg-surface-subtle p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-foreground">
                Vista previa en catálogo
              </span>
              <span className="font-mono text-muted-foreground tabular-nums">
                {normalizedDraftPhone
                  ? `wa.me/${normalizedDraftPhone}`
                  : 'wa.me/ (destinatario libre)'}
              </span>
            </div>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {previewMessage}
            </p>
          </div>

          {submitError ? (
            <Alert tone="error" title="No se pudo guardar WhatsApp">
              {submitError}
            </Alert>
          ) : null}

          {successMsg ? <Alert tone="success">{successMsg}</Alert> : null}

          <div className="flex justify-end pt-1">
            <Button
              type="submit"
              isLoading={saving}
              className="w-full sm:w-auto"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Guardar Canal de WhatsApp
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
