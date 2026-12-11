import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";

// "repo" lets signed-in users see their own private repositories. Use "read:user" alone for public data only.
export const { handlers, auth } = NextAuth({
  providers: [GitHub({ authorization: { params: { scope: "read:user repo" } } })],
  callbacks: {
    jwt({ token, account, profile }) {
      if (account) { token.accessToken = account.access_token; token.login = (profile as any)?.login; }
      return token;
    },
    session({ session, token }) {
      (session as any).accessToken = token.accessToken;
      (session as any).login = token.login;
      return session;
    },
  },
});
