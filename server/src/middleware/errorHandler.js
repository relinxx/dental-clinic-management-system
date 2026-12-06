export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, _req, res, _next) {
  // Handle PostgreSQL constraint errors cleanly
  if (err?.code === "23505") {
    return res.status(409).json({
      error: "A record with this unique value already exists (e.g., duplicate doctor email).",
      code: err.code,
    });
  }
  if (err?.code === "23503") {
    return res.status(409).json({
      error: "Cannot complete this action because related records exist (e.g., doctor has linked appointments).",
      code: err.code,
    });
  }
  if (err?.code === "22P02") {
    return res.status(400).json({
      error: "Invalid parameter or identifier format.",
      code: err.code,
    });
  }

  const status = err?.status || 500;
  console.error("[API Error]", err);
  res.status(status).json({
    error: err?.message || "Internal server error",
    ...(err?.details ? { details: err.details } : {}),
  });
}
