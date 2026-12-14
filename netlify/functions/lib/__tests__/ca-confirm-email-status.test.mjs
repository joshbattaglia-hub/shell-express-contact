import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fromAddressOnly } from "../../../../src/lib/emailStatus.ts";

const read = (p) => readFileSync(new URL("../../../../" + p, import.meta.url), "utf8");

describe("Admin email provider status", () => {
  it("takes the bare address out of a named from value", () => {
    assert.equal(fromAddressOnly("Express Help <noreply@expresshelp.com.au>"), "noreply@expresshelp.com.au");
    assert.equal(fromAddressOnly("noreply@expresshelp.com.au"), "noreply@expresshelp.com.au");
    assert.equal(fromAddressOnly(null), "");
  });

  it("shows the clear status only when configured, and setup steps only when not", () => {
    const s = read("src/pages/admin/SettingsPage.tsx");
    assert.match(s, /email\?\.configured \? \(/);
    assert.match(s, /Email is set up and sending from \{fromAddressOnly\(email\.from\)/);
    // Setup text lives in the not-configured branch only.
    const configuredBranch = s.slice(s.indexOf("email?.configured ? ("), s.indexOf(") : (", s.indexOf("email?.configured ? (")));
    assert.equal(configuredBranch.includes("Later: create a Resend account"), false);
    assert.equal(configuredBranch.includes("No third-party sign-up"), false);
    const notConfigured = s.slice(s.indexOf(") : (", s.indexOf("email?.configured ? (")));
    assert.match(notConfigured, /Later: create a Resend account/);
  });

  it("uses one shared Settings page for CA and CoCo", () => {
    const app = read("src/App.tsx");
    assert.match(app, /path="settings" element=\{<AdminSettings \/>\}/);
    const layout = read("src/pages/admin/AdminLayout.tsx");
    assert.match(layout, /coco/);
  });
});

describe("CA confirmation page", () => {
  it("shows only the new thank-you text for CA, with no reference", () => {
    const s = read("src/pages/ConfirmPage.tsx");
    const ca = s.slice(s.indexOf('if (tenant === "ca")'), s.indexOf("return (", s.indexOf('if (tenant === "ca")') + 30) + 0);
    const caBlock = s.slice(s.indexOf('if (tenant === "ca")'));
    const end = caBlock.indexOf("\n  }\n");
    const block = caBlock.slice(0, end);
    assert.match(block, /Thanks for contacting, a member of staff will be in touch shortly to assist\./);
    assert.equal(/reference/i.test(block.replace(/\/\/.*$/gm, "")), false);
    assert.equal(block.includes("ref-box"), false);
    assert.equal(block.includes("keep your reference"), false);
    void ca;
  });

  it("does not put the reference in the CA confirm URL", () => {
    const s = read("src/pages/EnquiryPage.tsx");
    assert.match(s, /if \(tenant === "ca"\) \{\s*navigate\(tenantPath\(tenant, "\/confirm"\)\);/);
  });

  it("keeps the reference in admin list, detail and CSV", () => {
    const admin = read("src/pages/admin/EnquiriesPage.tsx");
    assert.match(admin, /e\.reference/);
    const api = read("netlify/functions/enquiries.mjs");
    assert.match(api, /"reference"/);
    const submit = read("netlify/functions/submit.mjs");
    assert.match(submit, /reference/);
  });
});
