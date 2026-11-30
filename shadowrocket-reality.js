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

// Shadowrocket's YAML importer does not preserve the versioned TLS profile.
function transformFunction(response) {
  const proxies = ProxyUtils.parse(response.body);
  const needsProfile = proxy => proxy.name.startsWith("[xz] ") &&
    proxy.type === "vless" && proxy["client-fingerprint"] === "chrome140" &&
    proxy["reality-opts"]?.["support-x25519mlkem768"];
  if (!proxies.some(needsProfile)) return response;
  const links = proxies.map(proxy => {
    if (!needsProfile(proxy)) {
      const link = ProxyUtils.produce([proxy], "URI");
      if (!link) throw new Error("Cannot export Shadowrocket node: " + proxy.name);
      return link;
    }
    if (proxy.network !== "tcp" || proxy.flow !== "xtls-rprx-vision") {
      throw new Error("Unsupported self-hosted Shadowrocket transport: " + proxy.name);
    }
    const host = proxy.server.includes(":") ? "[" + proxy.server + "]" : proxy.server;
    const address = b64e(":" + proxy.uuid + "@" + host + ":" + proxy.port);
    const params = {
      remarks: proxy.name, tls: "1", peer: proxy.sni || proxy.servername, udp: proxy.udp ? "1" : "0",
      xtls: "2", pbk: proxy["reality-opts"]["public-key"],
      sid: proxy["reality-opts"]["short-id"], fingerprint: "Chrome140"
    };
    return "vless://" + address + "?" + Object.entries(params)
      .map(([key, value]) => key + "=" + encodeURIComponent(value)).join("&");
  });
  response.body = b64e(links.join("\n"));
  return response;
}
