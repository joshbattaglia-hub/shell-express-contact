import { describe, it, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import {
  buildHelpParts, formatPhoneDisplay, telHref, cleanPhone, surveyContactFromConfig,
} from "../../../../src/lib/cocoHelp.ts";

const text = (parts) => parts.map((p) => p.text).join("");

describe("CoCo help message", () => {
  it("builds the example message with spaced phone and links", () => {
    const parts = buildHelpParts("1800656055", "ContactUs-Retail@vivaenergy.com.au");
    assert.equal(text(parts), "Need help? Call us on 1800 656 055 or email ContactUs-Retail@vivaenergy.com.au.");
    const phone = parts.find((p) => p.kind === "phone");
    const email = parts.find((p) => p.kind === "email");
    assert.equal(phone.href, "tel:1800656055");
    assert.equal(email.href, "mailto:ContactUs-Retail@vivaenergy.com.au");
  });

  it("strips spaces and punctuation from the tel: href", () => {
    assert.equal(telHref("(03) 9123 4567"), "tel:0391234567");
    assert.equal(telHref("+61 3 9123 4567"), "tel:+61391234567");
    assert.equal(formatPhoneDisplay("0412345678"), "0412 345 678");
  });

  it("leaves out a blank phone cleanly", () => {
    const parts = buildHelpParts("", "help@example.com");
    assert.equal(text(parts), "Need help? Email help@example.com.");
    assert.equal(parts.some((p) => p.kind === "phone"), false);
  });

  it("leaves out a blank email cleanly", () => {
    const parts = buildHelpParts("1800656055", "  ");
    assert.equal(text(parts), "Need help? Call us on 1800 656 055.");
    assert.equal(parts.some((p) => p.kind === "email"), false);
  });

  it("never shows the xxxxxxxxx placeholder or invalid values", () => {
    assert.equal(cleanPhone("xxxxxxxxx"), "");
    const parts = buildHelpParts("xxxxxxxxx", "not-an-email");
    assert.equal(text(parts), "Need help? Please contact your Shell Express site team.");
    assert.equal(/x{3,}/i.test(text(parts)), false);
  });

  it("reads the raw Survey fields, not the Settings-overridden values", () => {
    const c = surveyContactFromConfig({
      survey: {
        phoneNumber: "xxxxxxxxx",
        contactEmail: "settings@example.com",
        surveyPhone: "1800656055",
        surveyEmail: "ContactUs-Retail@vivaenergy.com.au",
      },
    });
    assert.deepEqual(c, { phone: "1800656055", email: "ContactUs-Retail@vivaenergy.com.au" });
    // Older API without the raw fields: no fallback to Settings values.
    assert.deepEqual(
      surveyContactFromConfig({ survey: { phoneNumber: "xxxxxxxxx", contactEmail: "settings@example.com" } }),
      { phone: "", email: "" }
    );
  });
});

// public-config handler with an in-memory fake Blobs store (no network, no mail).
const data = new Map();
const fakeStore = {
  async get(key) { return data.has(key) ? structuredClone(data.get(key)) : null; },
  async setJSON(key, v) { data.set(key, structuredClone(v)); },
  async set(key, v) { data.set(key, v); },
  async delete(key) { data.delete(key); },
  async *list() { yield { blobs: [] }; },
  async getMetadata() { return null; },
};
mock.module("@netlify/blobs", { exports: { getStore: () => fakeStore } });
const { handler } = await import("../../public-config.mjs");

describe("public-config CoCo Survey contact fields", () => {
  beforeEach(() => { data.clear(); });

  const ev = (tenant) => ({
    httpMethod: "GET",
    headers: {},
    path: "/api/" + tenant + "/public-config",
    queryStringParameters: { tenant },
    rawUrl: "https://example.test/api/" + tenant + "/public-config?tenant=" + tenant,
  });

  it("returns the Survey phone/email even when Settings has its own values", async () => {
    data.set("t/coco/survey-config", {
      revision: 4, title: "", sitePickerEnabled: false,
      phoneNumber: "1800656055", contactEmail: "ContactUs-Retail@vivaenergy.com.au", steps: [],
    });
    data.set("t/coco/app-settings", {
      phoneNumber: "xxxxxxxxx", contactEmail: "settings@example.com", headerSubtext: "We're here to help", updatedAt: "x",
    });
    data.set("t/coco/sites", { seeded: true, revision: 2, sites: [] });
    const res = await handler(ev("coco"));
    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.survey.surveyPhone, "1800656055");
    assert.equal(body.survey.surveyEmail, "ContactUs-Retail@vivaenergy.com.au");
    // Existing fields unchanged for anything else that reads them.
    assert.equal(body.survey.phoneNumber, "xxxxxxxxx");
    assert.equal(body.headerSubtext, "We're here to help");
  });

  it("does not add Survey contact fields to the CA config", async () => {
    const res = await handler(ev("ca"));
    assert.equal(res.statusCode, 200);
    const body = JSON.parse(res.body);
    assert.equal(body.mode, "form");
    assert.equal("survey" in body, false);
  });
});
