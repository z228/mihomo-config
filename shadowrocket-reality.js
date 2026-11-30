// Apply only to the self-hosted subscription, preserving other clients' fingerprints.
function operator(proxies, targetPlatform) {
  if (String(targetPlatform).toLowerCase() !== "shadowrocket") return proxies;
  for (const proxy of proxies) {
    if (proxy.type === "vless" && proxy["reality-opts"]?.["support-x25519mlkem768"]) {
      proxy["client-fingerprint"] = "chrome140";
    }
  }
  return proxies;
}
