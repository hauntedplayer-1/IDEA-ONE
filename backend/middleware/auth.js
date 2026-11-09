const getFirebaseAdmin = require("../config/firebaseAdmin");

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }

  try {
    const decoded = await getFirebaseAdmin().auth().verifyIdToken(token);
    req.user = { uid: decoded.uid, email: decoded.email || null };
    next();
  } catch (error) {
    console.error("[Auth] Token verification failed:", error.message);
    res.status(401).json({ success: false, message: "Invalid or expired authentication token" });
  }
}

module.exports = requireAuth;
