const url = process.env.SUPABASE_URL || "https://gzspdvnszjjtyxigglpb.supabase.co";
const key = process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_WD30JjyP1XpFWE-xkdr-rg_32AoGXv0";
const userEndpoint = new URL("/auth/v1/user", url);

async function requireAuth(req, res, next) {
  const token = /^Bearer (\S+)$/i.exec(req.get("Authorization") || "")?.[1];
  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }

  try {
    const response = await fetch(userEndpoint, {
      headers: { apikey: key, Authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(5000),
      redirect: "error",
    });

    if ([400, 401, 403].includes(response.status)) {
      return res.status(401).json({ success: false, message: "Invalid or expired authentication token" });
    }
    if (!response.ok) throw new Error("Supabase Auth unavailable");

    const user = await response.json();
    if (typeof user.id !== "string" || !user.id || user.is_anonymous) {
      return res.status(401).json({ success: false, message: "A signed-in account is required" });
    }
    req.user = { uid: user.id };
  } catch {
    return res.status(503).json({ success: false, message: "Sign-in verification is temporarily unavailable" });
  }

  next();
}

module.exports = requireAuth;
