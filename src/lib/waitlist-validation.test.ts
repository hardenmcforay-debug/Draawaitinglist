import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SERVICE_OPTIONS } from "./constants";
import {
  publicError,
  sanitizeFieldErrors,
  sanitizePublicMessage,
  WAITLIST_PUBLIC_ERRORS,
} from "./waitlist-errors";
import { isSafeWaitlistInsertRow } from "./waitlist-insert-guard";
import {
  normalizePhone,
  parseWaitlistJson,
  parseWaitlistPayload,
  validateWaitlistInput,
  type WaitlistInput,
} from "./validations";

function validInput(overrides: Partial<WaitlistInput> = {}): WaitlistInput {
  return {
    fullName: "Aminata Kamara",
    phoneNumber: "076123456",
    email: "",
    location: "Freetown",
    occupation: "Student",
    referralSource: "Friends",
    services: ["Bus Booking"],
    website: "",
    ...overrides,
  };
}

function validInsertRow() {
  const { data } = validateWaitlistInput(validInput());
  assert.ok(data);
  return {
    full_name: data.fullName,
    phone_number: data.phoneNumber,
    email: data.email,
    location: data.location,
    occupation: data.occupation,
    referral_source: data.referralSource,
    services_of_interest: data.services,
  };
}

describe("waitlist field validation", () => {
  it("accepts normal Sierra Leonean names", () => {
    const result = validateWaitlistInput(validInput({ fullName: "Fatmata Koroma" }));
    assert.equal(result.data?.fullName, "Fatmata Koroma");
    assert.equal(result.fieldErrors, undefined);
  });

  it("accepts names with apostrophes, hyphens, and accents", () => {
    const apostrophe = validateWaitlistInput(
      validInput({ fullName: "  O'Neill   Kamara " }),
    );
    const hyphen = validateWaitlistInput(
      validInput({ fullName: "Jean-Luc Bangura" }),
    );
    const accented = validateWaitlistInput(
      validInput({ fullName: "José Álvarez" }),
    );

    assert.equal(apostrophe.data?.fullName, "O'Neill Kamara");
    assert.equal(hyphen.data?.fullName, "Jean-Luc Bangura");
    assert.equal(accented.data?.fullName, "José Álvarez");
  });

  it("accepts valid local and international phone numbers", () => {
    assert.equal(normalizePhone("076123456"), "+23276123456");
    assert.equal(normalizePhone("076 123 456"), "+23276123456");
    assert.equal(normalizePhone("76123456"), "+23276123456");
    assert.equal(normalizePhone("+232 76 123456"), "+23276123456");
    assert.equal(normalizePhone("0023276123456"), "+23276123456");
    assert.equal(normalizePhone("+1 202 555 0142"), "+12025550142");
    assert.equal(normalizePhone("+44 7400 123456"), "+447400123456");
  });

  it("preserves duplicate-phone identity across equivalent formats", () => {
    assert.equal(normalizePhone("076123456"), normalizePhone("+23276123456"));
    assert.equal(normalizePhone("076-123-456"), normalizePhone("23276123456"));
  });

  it("allows omitted optional email and normalizes provided email", () => {
    const omitted = validateWaitlistInput(validInput({ email: "" }));
    const normalized = validateWaitlistInput(
      validInput({ email: "  Aminata.Kamara@Example.COM " }),
    );

    assert.equal(omitted.data?.email, null);
    assert.equal(normalized.data?.email, "aminata.kamara@example.com");
  });

  it("accepts legitimate locations, occupations, and service selections", () => {
    const result = validateWaitlistInput(
      validInput({
        location: "Bo",
        occupation: "Business Owner/Entrepreneur",
        services: ["All Services"],
      }),
    );

    assert.equal(result.data?.location, "Bo");
    assert.equal(result.data?.occupation, "Business Owner/Entrepreneur");
    assert.deepEqual(result.data?.services, [...SERVICE_OPTIONS]);
  });

  it("deduplicates repeated service selections", () => {
    const result = validateWaitlistInput(
      validInput({
        services: ["Bus Booking", "Bus Booking", "Draa Card"],
      }),
    );

    assert.deepEqual(result.data?.services, ["Bus Booking", "Draa Card"]);
  });

  it("rejects empty required fields", () => {
    const result = validateWaitlistInput(
      validInput({
        fullName: "   ",
        phoneNumber: "",
        location: "",
        occupation: "",
        referralSource: "",
        services: [],
      }),
    );

    assert.equal(result.data, undefined);
    assert.equal(result.fieldErrors?.fullName, "Please enter your full name.");
    assert.equal(
      result.fieldErrors?.phoneNumber,
      "Please enter your phone or WhatsApp number.",
    );
    assert.equal(
      result.fieldErrors?.location,
      "Please select your city or district.",
    );
    assert.equal(result.fieldErrors?.occupation, "Please select your occupation.");
    assert.equal(
      result.fieldErrors?.services,
      "Please select a service of interest.",
    );
  });

  it("rejects extremely long strings", () => {
    const result = validateWaitlistInput(
      validInput({
        fullName: `Aminata ${"K".repeat(90)}`,
        email: `${"a".repeat(110)}@example.com`,
      }),
    );

    assert.equal(result.fieldErrors?.fullName, "Name must be between 2 and 80 characters.");
    assert.equal(result.fieldErrors?.email, "Email is too long.");
  });

  it("rejects invalid phone numbers and letter-padded values", () => {
    assert.equal(normalizePhone("123"), null);
    assert.equal(normalizePhone("+2327612345"), null);
    assert.equal(normalizePhone("abc076123456"), null);
    assert.equal(normalizePhone("tel:+23276123456"), null);

    const result = validateWaitlistInput(validInput({ phoneNumber: "07612" }));
    assert.equal(
      result.fieldErrors?.phoneNumber,
      "Please enter a valid phone or WhatsApp number.",
    );
  });

  it("rejects malformed email addresses", () => {
    const result = validateWaitlistInput(
      validInput({ email: "aminata@@example" }),
    );
    assert.equal(result.fieldErrors?.email, "Please enter a valid email address.");
  });

  it("rejects invalid service identifiers", () => {
    const result = validateWaitlistInput(
      validInput({ services: ["Bus Booking", "Crypto Trading"] }),
    );
    assert.equal(result.fieldErrors?.services, "Please select valid services.");
  });

  it("rejects null bytes, control characters, and bidi overrides", () => {
    const named = validateWaitlistInput(
      validInput({ fullName: "Aminata\u0000 Kamara" }),
    );
    const email = validateWaitlistInput(
      validInput({ email: "amina\u0007ta@example.com" }),
    );
    const phone = validateWaitlistInput(
      validInput({ phoneNumber: "076123456\u202E" }),
    );

    assert.equal(named.fieldErrors?.fullName, "Please enter a valid name.");
    assert.equal(email.fieldErrors?.email, "Please enter a valid email address.");
    assert.equal(
      phone.fieldErrors?.phoneNumber,
      "Please enter a valid phone or WhatsApp number.",
    );
  });

  it("rejects HTML, JavaScript-like, and SQL injection-like field values", () => {
    const htmlName = validateWaitlistInput(
      validInput({ fullName: "<script>alert(1)</script> Kamara" }),
    );
    const jsEmail = validateWaitlistInput(
      validInput({ email: "javascript:alert(1)@example.com" }),
    );
    const sqlLocation = validateWaitlistInput(
      validInput({ location: "Freetown'; DROP TABLE draa_waitlist;--" }),
    );
    const sqlOccupation = validateWaitlistInput(
      validInput({ occupation: "Student' OR '1'='1" }),
    );

    assert.equal(htmlName.fieldErrors?.fullName, "Please enter a valid name.");
    assert.equal(jsEmail.fieldErrors?.email, "Please enter a valid email address.");
    assert.equal(
      sqlLocation.fieldErrors?.location,
      "Please select a valid city or district.",
    );
    assert.equal(
      sqlOccupation.fieldErrors?.occupation,
      "Please select a valid occupation.",
    );
  });
});

describe("waitlist payload parsing", () => {
  it("accepts omitted optional email", () => {
    const parsed = parseWaitlistPayload({
      fullName: "Aminata Kamara",
      phoneNumber: "076123456",
      location: "Freetown",
      occupation: "Student",
      referralSource: "Friends",
      services: ["Bus Booking"],
    });

    assert.equal(parsed.ok, true);
    if (parsed.ok) {
      assert.equal(parsed.input.email, "");
      const validated = validateWaitlistInput(parsed.input);
      assert.equal(validated.data?.email, null);
    }
  });

  it("rejects malformed JSON", () => {
    const parsed = parseWaitlistJson("{fullName:");
    assert.deepEqual(parsed, { ok: false, reason: "malformed_json" });
  });

  it("rejects unexpected request properties", () => {
    const parsed = parseWaitlistPayload({
      ...validInput(),
      role: "admin",
      table: "draa_waitlist",
    });
    assert.deepEqual(parsed, { ok: false, reason: "unexpected_keys" });
  });

  it("rejects unexpected objects, arrays, and nested values", () => {
    assert.deepEqual(parseWaitlistPayload(["Aminata Kamara"]), {
      ok: false,
      reason: "invalid_payload",
    });
    assert.deepEqual(
      parseWaitlistPayload({
        ...validInput(),
        fullName: { first: "Aminata", last: "Kamara" },
      }),
      { ok: false, reason: "invalid_payload" },
    );
    assert.deepEqual(
      parseWaitlistPayload({
        ...validInput(),
        services: [{ name: "Bus Booking" }],
      }),
      { ok: false, reason: "invalid_payload" },
    );
    assert.deepEqual(
      parseWaitlistPayload({
        ...validInput(),
        occupation: ["Student"],
      }),
      { ok: false, reason: "invalid_payload" },
    );
  });

  it("rejects oversized payload fields before validation", () => {
    const parsed = parseWaitlistPayload({
      ...validInput(),
      fullName: "A".repeat(201),
    });
    assert.deepEqual(parsed, { ok: false, reason: "invalid_payload" });
  });
});

describe("insert guard and public errors", () => {
  it("accepts a fully validated insert row", () => {
    assert.equal(isSafeWaitlistInsertRow(validInsertRow()), true);
  });

  it("rejects insert rows that skip normalization or include unsafe values", () => {
    const row = validInsertRow();

    assert.equal(
      isSafeWaitlistInsertRow({
        ...row,
        full_name: "Aminata Kamara\u0000",
      }),
      false,
    );
    assert.equal(
      isSafeWaitlistInsertRow({
        ...row,
        phone_number: "076123456",
      }),
      false,
    );
    assert.equal(
      isSafeWaitlistInsertRow({
        ...row,
        email: "Aminata.Kamara@Example.COM",
      }),
      false,
    );
    assert.equal(
      isSafeWaitlistInsertRow({
        ...row,
        services_of_interest: ["Bus Booking", "Bus Booking"],
      }),
      false,
    );
    assert.equal(
      isSafeWaitlistInsertRow({
        ...row,
        location: "Freetown<script>",
      }),
      false,
    );
  });

  it("keeps public errors free of internals", () => {
    const failure = publicError("validation", {
      fullName: "Please enter a valid name.",
      email: "syntax error at or near SELECT",
    });

    assert.equal(failure.error, WAITLIST_PUBLIC_ERRORS.validation);
    assert.deepEqual(sanitizeFieldErrors(failure.fieldErrors), {
      fullName: "Please enter a valid name.",
    });
    assert.equal(
      sanitizePublicMessage("ZodError: invalid_type at phoneNumber"),
      WAITLIST_PUBLIC_ERRORS.unexpected,
    );
    assert.equal(
      sanitizePublicMessage("relation draa_waitlist does not exist"),
      WAITLIST_PUBLIC_ERRORS.unexpected,
    );
  });
});
