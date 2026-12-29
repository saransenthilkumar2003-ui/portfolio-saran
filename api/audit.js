const AUDIT_NOTICE_VERSION = "audit-v2";

function detectModeAndLimit(rawInput) {
  const trimmed = rawInput.trim();
  const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  const noSlash = parsed.pathname.replace(/\/+$/, "");
  const isDomain = noSlash === "" && !parsed.search && !parsed.hash;
  return {
    mode: isDomain ? "domain_crawl" : "single_page",
    limit: isDomain ? 30 : 1,
    normalizedUrl: parsed.toString(),
  };
}

async function submitAudit({ url, email, permission }) {
  const { limit, normalizedUrl } = detectModeAndLimit(url);
  const res = await fetch("/api/audit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      url: normalizedUrl,
      email,
      permission: Boolean(permission),
      noticeVersion: AUDIT_NOTICE_VERSION,
      limit,
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Audit failed");
  return data;
}
