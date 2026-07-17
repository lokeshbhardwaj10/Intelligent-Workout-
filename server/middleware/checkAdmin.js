const checkAdmin = (req, res, next) => {
  if (!req.user || req.user.userType !== 'admin') {
    return res.status(403).json({ success: false, error: 'Admin access required', errors: [] });
  }
  next();
};

module.exports = checkAdmin;
