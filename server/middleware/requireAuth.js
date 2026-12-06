// Put this in front of any route that needs a logged-in student.
export function requireAuth(req, res, next) {
  if (!req.session.studentId) {
    return res.status(401).json({ message: "Please log in first." });
  }
  next();
}