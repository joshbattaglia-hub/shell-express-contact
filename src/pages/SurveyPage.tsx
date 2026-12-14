import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import BrandHeader from "../components/BrandHeader";
import { api } from "../lib/api";
import { useTenant, tenantPath } from "../hooks/useTenant";
import { buildHelpParts, surveyContactFromConfig } from "../lib/cocoHelp";

/**
 * CoCo help page. No form: shows one help message built from the CoCo admin
 * Survey "Contact phone" and "Contact email" fields. Nothing is submitted.
 */
export default function SurveyPage() {
  const tenant = useTenant();
  const [headerSubtext, setHeaderSubtext] = useState("We're here to help");
  const [contact, setContact] = useState<{ phone: string; email: string } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (tenant !== "coco") return;
    api<unknown>(tenant, "public-config")
      .then((d) => {
        const sub = (d as { headerSubtext?: unknown }).headerSubtext;
        if (typeof sub === "string" && sub) setHeaderSubtext(sub);
        setContact(surveyContactFromConfig(d));
      })
      .catch(() => setFailed(true));
  }, [tenant]);

  if (tenant !== "coco") {
    return <Navigate to={tenantPath(tenant)} replace />;
  }

  const parts = contact ? buildHelpParts(contact.phone, contact.email) : null;

  return (
    <div className="page">
      <BrandHeader subtitle={headerSubtext} />
      <section className="hero-card survey-card coco-help-card">
        {parts ? (
          <p className="survey-message coco-help-message">
            {parts.map((p, i) =>
              p.kind === "text" ? (
                <span key={i}>{p.text}</span>
              ) : (
                <a key={i} className={"coco-help-link" + (p.kind === "phone" ? " coco-help-phone" : "")} href={p.href}>
                  {p.text}
                </a>
              )
            )}
          </p>
        ) : failed ? (
          <p className="survey-message coco-help-message">Need help? Please contact your Shell Express site team.</p>
        ) : (
          <p className="muted">Loading…</p>
        )}
      </section>
    </div>
  );
}
