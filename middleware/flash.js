export function flashMiddleware(req, res, next) {
  res.locals.flash = req.session.flash || null;
  delete req.session.flash;

  res.flash = (type, message) => {
    req.session.flash = { [type]: message };
  };

  next();
}
