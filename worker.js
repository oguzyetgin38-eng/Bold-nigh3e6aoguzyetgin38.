
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // MEVCUT VERİ SİSTEMİ
    if (url.pathname === "/api/data") {
      if (request.method === "GET") {
        const data = await env.Kv.get("businessData", "json");
        return Response.json(data || {});
      }

      if (request.method === "POST") {
        const password = request.headers.get("X-Admin-Password");

        if (!env.ADMIN_PASSWORD || password !== env.ADMIN_PASSWORD) {
          return Response.json(
            { error: "Yetkisiz giriş" },
            { status: 401 }
          );
        }

        try {
          const data = await request.json();
          await env.Kv.put("businessData", JSON.stringify(data));
          return Response.json({ status: "success" });
        } catch {
          return Response.json(
            { error: "Geçersiz veri" },
            { status: 400 }
          );
        }
      }
    }

    // CLOUDINARY GÜVENLİ YÜKLEME İMZASI
    if (url.pathname === "/api/cloudinary-sign") {
      if (request.method !== "POST") {
        return Response.json(
          { error: "Yöntem desteklenmiyor" },
          { status: 405 }
        );
      }

      const password = request.headers.get("X-Admin-Password");

      if (!env.ADMIN_PASSWORD || password !== env.ADMIN_PASSWORD) {
        return Response.json(
          { error: "Yetkisiz giriş" },
          { status: 401 }
        );
      }

      if (
        !env.CLOUDINARY_CLOUD_NAME ||
        !env.CLOUDINARY_API_KEY ||
        !env.CLOUDINARY_API_SECRET
      ) {
        return Response.json(
          { error: "Cloudinary ayarları eksik" },
          { status: 500 }
        );
      }

      try {
        const timestamp = Math.floor(Date.now() / 1000);
        const folder = "pinarbasi-oto-detailing";

        const params =
          `folder=${folder}&timestamp=${timestamp}`;

        const encoder = new TextEncoder();

        const key = await crypto.subtle.importKey(
          "raw",
          encoder.encode(env.CLOUDINARY_API_SECRET),
          { name: "HMAC", hash: "SHA-1" },
          false,
          ["sign"]
        );

        const signatureBuffer = await crypto.subtle.sign(
          "HMAC",
          key,
          encoder.encode(params)
        );

        const signature = Array.from(
          new Uint8Array(signatureBuffer)
        )
          .map(byte => byte.toString(16).padStart(2, "0"))
          .join("");

        return Response.json({
          cloud_name: env.CLOUDINARY_CLOUD_NAME,
          api_key: env.CLOUDINARY_API_KEY,
          timestamp,
          folder,
          signature
        });

      } catch {
        return Response.json(
          { error: "İmza oluşturulamadı" },
          { status: 500 }
        );
      }
    }

    return env.ASSETS.fetch(request);
  }
};
