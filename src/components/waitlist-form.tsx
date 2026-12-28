"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, LoaderCircle, Mail, Phone, User } from "lucide-react";
import { joinWaitlist } from "@/app/actions/waitlist";
import {
  ALL_SERVICES_OPTION,
  OCCUPATION_OPTIONS,
  REFERRAL_SOURCE_OPTIONS,
  SERVICE_OPTIONS,
  SIERRA_LEONE_LOCATIONS,
} from "@/lib/constants";
import { validateWaitlistInput, type FieldErrors } from "@/lib/validations";

const initialForm = {
  fullName: "",
  phoneNumber: "",
  email: "",
  location: "",
  occupation: "",
  referralSource: "",
  service: "",
  website: "",
};

export function WaitlistForm() {
  const [form, setForm] = useState(initialForm);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [focusField, setFocusField] = useState("fullName");
  const [mounted, setMounted] = useState(false);
  const formHistoryPushed = useRef(false);
  const pendingRef = useRef(false);

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  function openForm(fieldId = "fullName") {
    setFocusField(fieldId);
    setExpanded(true);
  }

  function closeForm() {
    if (pending) {
      return;
    }
    setExpanded(false);
  }

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!expanded || !window.matchMedia("(max-width: 639.98px)").matches) {
      return;
    }

    if (!formHistoryPushed.current) {
      history.pushState({ draaWaitlistForm: true }, "");
      formHistoryPushed.current = true;
    }

    const viewport = window.visualViewport;
    let closedHeight = viewport?.height ?? window.innerHeight;
    let keyboardSeen = false;
    let keyboardClosedAt = 0;
    let keyboardBackUsed = false;

    function viewportHeight() {
      return window.visualViewport?.height ?? window.innerHeight;
    }

    function keyboardOpen() {
      return viewportHeight() < closedHeight - 80;
    }

    function typingField(element: Element | null) {
      return (
        element instanceof HTMLElement &&
        (element.tagName === "INPUT" || element.tagName === "TEXTAREA") &&
        element.closest(".waitlist-modal-panel") !== null
      );
    }

    function armKeyboardStep() {
      keyboardBackUsed = false;
      keyboardClosedAt = 0;
    }

    function onViewport() {
      const height = viewportHeight();
      if (height < closedHeight - 80) {
        keyboardSeen = true;
        armKeyboardStep();
        return;
      }
      if (height > closedHeight) {
        closedHeight = height;
      }
      if (keyboardSeen && !keyboardOpen()) {
        keyboardClosedAt = Date.now();
      }
    }

    function onFocusIn(event: FocusEvent) {
      if (typingField(event.target as Element | null)) {
        armKeyboardStep();
      }
    }

    function shouldKeepBlurForm() {
      if (keyboardBackUsed) {
        return false;
      }
      if (keyboardOpen()) {
        return true;
      }
      if (keyboardClosedAt && Date.now() - keyboardClosedAt < 600) {
        return true;
      }
      return typingField(document.activeElement) && !keyboardSeen;
    }

    function onPopState() {
      if (!formHistoryPushed.current) {
        return;
      }

      if (pendingRef.current) {
        history.pushState({ draaWaitlistForm: true }, "");
        return;
      }

      if (shouldKeepBlurForm()) {
        const active = document.activeElement;
        if (active instanceof HTMLElement) {
          active.blur();
        }
        keyboardBackUsed = true;
        history.pushState({ draaWaitlistForm: true }, "");
        return;
      }

      formHistoryPushed.current = false;
      setExpanded(false);
    }

    if (typingField(document.activeElement) || keyboardOpen()) {
      armKeyboardStep();
      if (keyboardOpen()) {
        keyboardSeen = true;
      }
    }

    viewport?.addEventListener("resize", onViewport);
    window.addEventListener("resize", onViewport);
    window.addEventListener("popstate", onPopState);
    document.addEventListener("focusin", onFocusIn);
    return () => {
      viewport?.removeEventListener("resize", onViewport);
      window.removeEventListener("resize", onViewport);
      window.removeEventListener("popstate", onPopState);
      document.removeEventListener("focusin", onFocusIn);
    };
  }, [expanded]);

  useEffect(() => {
    if (expanded || !formHistoryPushed.current) {
      return;
    }

    formHistoryPushed.current = false;
    history.back();
  }, [expanded]);

  useEffect(() => {
    if (
      form.referralSource &&
      !(REFERRAL_SOURCE_OPTIONS as readonly string[]).includes(form.referralSource)
    ) {
      setForm((current) => ({ ...current, referralSource: "" }));
    }
  }, [form.referralSource]);

  useEffect(() => {
    if (!success) {
      return;
    }

    const timer = window.setTimeout(() => {
      setSuccess(false);
      setExpanded(false);
      setForm(initialForm);
      setFieldErrors({});
      setError(null);
    }, 4000);

    return () => window.clearTimeout(timer);
  }, [success]);

  useEffect(() => {
    if (!expanded) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        closeForm();
      }
    }

    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [expanded, pending]);

  useEffect(() => {
    if (!expanded) {
      return;
    }

    const focusTimer = window.setTimeout(() => {
      document.getElementById(focusField)?.focus();
    }, 40);

    return () => window.clearTimeout(focusTimer);
  }, [expanded, focusField]);

  function payloadFrom(values: typeof initialForm) {
    return {
      fullName: values.fullName,
      phoneNumber: values.phoneNumber,
      email: values.email,
      location: values.location,
      occupation: values.occupation,
      referralSource: values.referralSource,
      services: values.service ? [values.service] : [],
      website: values.website,
    };
  }

  function update<K extends keyof typeof initialForm>(
    key: K,
    value: (typeof initialForm)[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({
      ...current,
      [key === "service" ? "services" : key]: undefined,
    }));
  }

  function revealFieldMessage(field: keyof FieldErrors, values = form) {
    const local = validateWaitlistInput(payloadFrom(values));
    setFieldErrors((current) => ({
      ...current,
      [field]: local.fieldErrors?.[field] ?? current[field],
    }));
  }

  function focusFirstEmptyField(errors: FieldErrors, focus = true) {
    const order: Array<keyof FieldErrors> = [
      "fullName",
      "phoneNumber",
      "location",
      "email",
      "occupation",
      "services",
      "referralSource",
    ];
    const first = order.find((field) => errors[field]);
    if (!first) {
      return;
    }

    const id = first === "services" ? "service" : first;
    window.setTimeout(() => {
      const target = document.getElementById(id);
      target?.scrollIntoView({ block: "center", behavior: "smooth" });
      if (focus) {
        target?.focus();
      }
    }, 40);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || success) {
      return;
    }

    const local = validateWaitlistInput(payloadFrom(form));
    if (local.fieldErrors) {
      setExpanded(true);
      setError(null);
      setFieldErrors(local.fieldErrors);
      focusFirstEmptyField(local.fieldErrors);
      return;
    }

    if (!navigator.onLine) {
      setExpanded(true);
      setError("You are offline. Check your connection and try again.");
      return;
    }

    setPending(true);
    setError(null);

    try {
      const result = await joinWaitlist(payloadFrom(form));

      if (result.ok) {
        setSuccess(true);
        setFieldErrors({});
        return;
      }

      setFieldErrors(result.fieldErrors ?? {});
      setError(result.fieldErrors ? null : result.error);
      if (result.fieldErrors) {
        focusFirstEmptyField(result.fieldErrors, false);
      }
    } catch {
      setError("Something went wrong. Please try again in a moment.");
    } finally {
      setPending(false);
    }
  }

  const successPanel = (
    <div className="success-panel" role="status" aria-live="polite">
      <CheckCircle2 className="h-10 w-10 text-draa" strokeWidth={1.6} />
      <h3 className="mt-4 text-2xl font-semibold tracking-tight text-white">
        You&apos;re on the list!
      </h3>
      <p className="mt-3 max-w-md text-[0.95rem] leading-relaxed text-white/65">
        Thanks for joining us, We&apos;ll keep you updated as Draa gets closer
        to launch.
      </p>
    </div>
  );

  const preview = (
    <div className="grid gap-5 sm:grid-cols-2">
      <Field
        id="preview-fullName"
        label="Full name"
        required
        error={fieldErrors.fullName}
      >
        <FieldIcon icon={User}>
          <input
            id="preview-fullName"
            readOnly
            value={form.fullName}
            aria-labelledby="preview-fullName-label"
            aria-invalid={Boolean(fieldErrors.fullName)}
            aria-describedby={
              fieldErrors.fullName ? "preview-fullName-error" : undefined
            }
            className="input input-with-icon cursor-pointer"
            onClick={() => openForm("fullName")}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openForm("fullName");
              }
            }}
          />
        </FieldIcon>
      </Field>
      <Field
        id="preview-phoneNumber"
        label="Phone / WhatsApp number"
        required
        error={fieldErrors.phoneNumber}
      >
        <FieldIcon icon={Phone}>
          <input
            id="preview-phoneNumber"
            readOnly
            value={form.phoneNumber}
            aria-labelledby="preview-phoneNumber-label"
            aria-invalid={Boolean(fieldErrors.phoneNumber)}
            aria-describedby={
              fieldErrors.phoneNumber ? "preview-phoneNumber-error" : undefined
            }
            className="input input-with-icon cursor-pointer"
            onClick={() => openForm("phoneNumber")}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openForm("phoneNumber");
              }
            }}
          />
        </FieldIcon>
      </Field>
      <Field
        id="preview-location"
        label="City or district"
        required
        error={fieldErrors.location}
      >
        <input
          id="preview-location"
          readOnly
          value={form.location}
          aria-labelledby="preview-location-label"
          aria-invalid={Boolean(fieldErrors.location)}
          aria-describedby={
            fieldErrors.location ? "preview-location-error" : undefined
          }
          className="input cursor-pointer"
          onClick={() => openForm("location")}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              openForm("location");
            }
          }}
        />
      </Field>
      <Field
        id="preview-email"
        label="Email address"
        hint="Optional"
        error={fieldErrors.email}
        className="max-sm:hidden"
      >
        <FieldIcon icon={Mail}>
          <input
            id="preview-email"
            readOnly
            value={form.email}
            aria-labelledby="preview-email-label"
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={
              fieldErrors.email ? "preview-email-error" : undefined
            }
            className="input input-with-icon cursor-pointer"
            onClick={() => openForm("email")}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openForm("email");
              }
            }}
          />
        </FieldIcon>
      </Field>
    </div>
  );

  const fullForm = (
    <form
      onSubmit={onSubmit}
      className="relative space-y-5"
      noValidate
      aria-busy={pending}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          id="fullName"
          label="Full name"
          required
          error={fieldErrors.fullName}
        >
          <FieldIcon icon={User}>
            <input
              id="fullName"
              name="fullName"
              aria-labelledby="fullName-label"
              autoComplete="name"
              value={form.fullName}
              onChange={(event) => update("fullName", event.target.value)}
              onBlur={() => revealFieldMessage("fullName")}
              className="input input-with-icon"
              maxLength={80}
              disabled={pending}
              aria-invalid={Boolean(fieldErrors.fullName)}
              aria-describedby={fieldErrors.fullName ? "fullName-error" : undefined}
            />
          </FieldIcon>
        </Field>

        <Field
          id="phoneNumber"
          label="Phone / WhatsApp number"
          required
          error={fieldErrors.phoneNumber}
        >
          <FieldIcon icon={Phone}>
            <input
              id="phoneNumber"
              name="phoneNumber"
              aria-labelledby="phoneNumber-label"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={form.phoneNumber}
              onChange={(event) => update("phoneNumber", event.target.value)}
              onBlur={() => revealFieldMessage("phoneNumber")}
              className="input input-with-icon"
              maxLength={20}
              disabled={pending}
              aria-invalid={Boolean(fieldErrors.phoneNumber)}
              aria-describedby={
                fieldErrors.phoneNumber ? "phoneNumber-error" : undefined
              }
            />
          </FieldIcon>
        </Field>

        <Field
          id="location"
          label="City or district"
          required
          error={fieldErrors.location}
        >
          <ChoiceSelect
            id="location"
            name="location"
            label="City or district"
            value={form.location}
            options={SIERRA_LEONE_LOCATIONS}
            disabled={pending}
            invalid={Boolean(fieldErrors.location)}
            describedBy={fieldErrors.location ? "location-error" : undefined}
            onChange={(value) => update("location", value)}
            onLeaveEmpty={() => revealFieldMessage("location")}
          />
        </Field>

        <Field
          id="email"
          label="Email address"
          hint="Optional"
          error={fieldErrors.email}
        >
          <FieldIcon icon={Mail}>
            <input
              id="email"
              name="email"
              aria-labelledby="email-label"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => update("email", event.target.value)}
              onBlur={() => revealFieldMessage("email")}
              className="input input-with-icon"
              maxLength={120}
              disabled={pending}
              aria-invalid={Boolean(fieldErrors.email)}
              aria-describedby={fieldErrors.email ? "email-error" : undefined}
            />
          </FieldIcon>
        </Field>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Field
          id="occupation"
          label="Occupation"
          required
          error={fieldErrors.occupation}
        >
          <ChoiceSelect
            id="occupation"
            name="occupation"
            label="Occupation"
            value={form.occupation}
            options={OCCUPATION_OPTIONS}
            disabled={pending}
            invalid={Boolean(fieldErrors.occupation)}
            describedBy={fieldErrors.occupation ? "occupation-error" : undefined}
            onChange={(value) => update("occupation", value)}
            onLeaveEmpty={() => revealFieldMessage("occupation")}
          />
        </Field>

        <Field
          id="service"
          label="Services of interest"
          required
          error={fieldErrors.services}
        >
          <ChoiceSelect
            id="service"
            name="service"
            label="Services of interest"
            value={form.service}
            options={[ALL_SERVICES_OPTION, ...SERVICE_OPTIONS]}
            disabled={pending}
            invalid={Boolean(fieldErrors.services)}
            describedBy={fieldErrors.services ? "service-error" : undefined}
            onChange={(value) => update("service", value)}
            onLeaveEmpty={() => revealFieldMessage("services")}
          />
        </Field>

        <Field
          id="referralSource"
          label="How did you know about Draa?"
          required
          error={fieldErrors.referralSource}
        >
          <ChoiceSelect
            id="referralSource"
            name="referralSource"
            label="How did you know about Draa?"
            value={form.referralSource}
            options={REFERRAL_SOURCE_OPTIONS}
            disabled={pending}
            invalid={Boolean(fieldErrors.referralSource)}
            describedBy={
              fieldErrors.referralSource ? "referralSource-error" : undefined
            }
            onChange={(value) => update("referralSource", value)}
            onLeaveEmpty={() => revealFieldMessage("referralSource")}
          />
        </Field>
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={form.website}
          onChange={(event) => update("website", event.target.value)}
        />
      </div>

      {error ? (
        <p className="text-sm text-red-200" role="alert">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        className="btn-primary w-full"
        disabled={pending}
        aria-disabled={pending}
      >
        {pending ? (
          <>
            <LoaderCircle className="h-4 w-4 animate-spin motion-reduce:animate-none" />
            Joining…
          </>
        ) : (
          "Join the Waiting List"
        )}
      </button>
    </form>
  );

  const modal =
    mounted && expanded
      ? createPortal(
          <div
            className="waitlist-modal"
            onPointerDown={(event) => {
              if (event.target !== event.currentTarget) {
                return;
              }
              if (document.querySelector(".choice-select-list")) {
                return;
              }
              closeForm();
            }}
          >
            <div
              className="form-shell waitlist-modal-panel"
              role="dialog"
              aria-modal="true"
              aria-labelledby="waitlist-dialog-title"
            >
              <h3 id="waitlist-dialog-title" className="sr-only">
                Join the waiting list
              </h3>
              {success ? successPanel : fullForm}
            </div>
          </div>,
          document.body,
        )
      : null;

  if (success && !expanded) {
    return successPanel;
  }

  return (
    <>
      {preview}
      {modal}
    </>
  );
}

function ChoiceSelect({
  id,
  name,
  label,
  value,
  options,
  disabled,
  invalid,
  describedBy,
  onChange,
  onLeaveEmpty,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  options: readonly string[];
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  onChange: (value: string) => void;
  onLeaveEmpty?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  function placeMenu() {
    const trigger = triggerRef.current;
    if (!trigger) {
      return;
    }

    const rect = trigger.getBoundingClientRect();
    const gap = 6;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < 300 && spaceAbove > spaceBelow;
    const maxHeight = Math.min(360, Math.max(160, openUp ? spaceAbove : spaceBelow));
    const renderedHeight = listRef.current?.getBoundingClientRect().height ?? maxHeight;
    const nextMenu = {
      top: openUp
        ? Math.max(8, rect.top - gap - renderedHeight)
        : rect.bottom + gap,
      left: rect.left,
      width: rect.width,
      maxHeight,
    };

    setMenu((current) =>
      current &&
      current.top === nextMenu.top &&
      current.left === nextMenu.left &&
      current.width === nextMenu.width &&
      current.maxHeight === nextMenu.maxHeight
        ? current
        : nextMenu,
    );
  }

  useEffect(() => {
    if (!open) {
      return;
    }

    placeMenu();
    const panel = document.querySelector(".waitlist-modal-panel");

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
      }
    }

    function onReposition() {
      placeMenu();
    }

    document.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("resize", onReposition);
    panel?.addEventListener("scroll", onReposition);

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("resize", onReposition);
      panel?.removeEventListener("scroll", onReposition);
    };
  }, [open]);

  useEffect(() => {
    if (open && menu) {
      placeMenu();
    }
  }, [open, menu]);

  useEffect(() => {
    if (disabled) {
      setOpen(false);
    }
  }, [disabled]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        className={`input input-select choice-select-trigger ${value ? "" : "is-placeholder"}`}
        disabled={disabled}
        aria-labelledby={`${id}-label`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        onClick={() => setOpen((current) => !current)}
        onBlur={() => {
          if (!open && !value) {
            onLeaveEmpty?.();
          }
        }}
      >
        <span>{value}</span>
      </button>
      <input type="hidden" name={name} value={value} />
      {open && menu
        ? createPortal(
            <>
              <div
                className="choice-select-dismiss"
                aria-hidden="true"
                onPointerDown={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                }}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  setOpen(false);
                  if (!value) {
                    onLeaveEmpty?.();
                  }
                }}
              />
              <div
                ref={listRef}
                className="choice-select-list"
                role="listbox"
                aria-label={label}
                style={{
                  top: menu.top,
                  left: menu.left,
                  width: menu.width,
                  maxHeight: menu.maxHeight,
                }}
              >
                {options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    role="option"
                    aria-selected={value === option}
                    className={`choice-select-option ${value === option ? "is-selected" : ""}`}
                    onClick={() => {
                      onChange(option);
                      setOpen(false);
                    }}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </>,
            document.body,
          )
        : null}
    </>
  );
}

function FieldIcon({
  icon: Icon,
  children,
}: {
  icon: typeof User;
  children: ReactNode;
}) {
  return (
    <div className="input-icon-wrap">
      <Icon className="input-icon" aria-hidden="true" strokeWidth={1.8} />
      {children}
    </div>
  );
}

function Field({
  id,
  label,
  required,
  hint,
  error,
  className,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className ? `space-y-2 ${className}` : "space-y-2"}>
      <label id={`${id}-label`} className="flex items-baseline justify-between text-sm font-medium text-white">
        <span>
          {label} {required ? <span className="text-draa">*</span> : null}
        </span>
        {hint ? <span className="font-normal text-white/40">{hint}</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-red-300" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
