import { getDb } from "./db.js";

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : undefined;

    if (!token) {
      return res.status(401).json({ error: "Missing bearer token" });
    }

    const db = await getDb();
    const user = await db.collection("users").findOne({
      sessionToken: token,
      sessionExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      return res.status(401).json({ error: "Invalid or expired token" });
    }

    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}
