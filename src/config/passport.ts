import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import pool from "./db";

passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
      callbackURL: "/auth/google/callback",
    },
    async (accessToken, refreshToken, profile, done) => {
      const googleId = profile.id;
      const email = profile.emails?.[0].value;
      const name = profile.displayName;
      const photo = profile.photos?.[0].value;

      // Find or create user in your DB
      const res = await pool.query(
        "SELECT * FROM users WHERE google_id = $1",
        [googleId]
      );
      let user = res.rows[0];
      if (!user) {
        const insert = await pool.query(
          "INSERT INTO users (google_id, name, email, photo) VALUES ($1, $2, $3, $4) RETURNING *",
          [googleId, name, email, photo]
        );
        user = insert.rows[0];
      }
      done(null, user);
    }
  )
);

// Serialize/deserialize user for session
passport.serializeUser((user: any, done) => {
  console.log(user)
  done(null, user.id)
});
passport.deserializeUser(async (id: number, done) => {
  const res = await pool.query("SELECT * FROM users WHERE id = $1", [id]);
  done(null, res.rows[0]);
});

export default passport