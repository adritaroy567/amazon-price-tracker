import express from "express";
import passport from "passport";

import { scrapeProduct } from "../controllers/productController";

const router = express.Router();

router.get(
  "/auth/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

router.get(
  "/auth/google/callback",
  passport.authenticate("google", { failureRedirect: "/", keepSessionInfo: true }),
  (req, res) => {
    const intent = req.session.scrapeIntent;
    console.log('intent', intent)
    if (intent && intent.url) {
      delete req.session.scrapeIntent;
      req.body = { url: intent.url };
      return scrapeProduct(req, res);
    }

    res.redirect("/"); // Redirect to home or dashboard after successful login
  }
);

router.get('/logout', (req, res, next) => {
  req.logout((err) => next(err));
  res.redirect('/');
});

export default router;
