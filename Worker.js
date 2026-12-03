export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/data") {
      if (request.method === "GET") {
        const data = await env.Kv.get("businessData", "json");
        return Response.json(data || {});
      }

      if (request.method === "POST") {
        const password = request.headers.get("X-Admin-Password");

        if (!env.ADMIN_PASSWORD || password !== env.ADMIN_PASSWORD) {
          return Response.json({ error: "Yetkisiz giriş" }, { status: 401 });
        }

        try {
          const data = await request.json();
          await env.Kv.put("businessData", JSON.stringify(data));
          return Response.json({ status: "success" });
        } catch {
          return Response.json({ error: "Geçersiz veri" }, { status: 400 });
        }
      }
    }

    return env.ASSETS.fetch(request);
  }
};
