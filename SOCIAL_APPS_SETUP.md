# Strata social apps

GitHub public profile and repository data loads from the official GitHub REST API without credentials. OAuth enables private repositories, pinned repositories and contribution totals through GitHub GraphQL, plus starring repositories and creating issues when the account has permission.

LinkedIn uses its official Sign In with LinkedIn OpenID Connect flow. Strata displays only claims returned by `/v2/userinfo`. Headline and experience data require additional LinkedIn API product access; Strata does not scrape profile pages.

## Local OAuth configuration

1. Copy `.env.example` to `.env.local` and add provider credentials there. `.env.local` is ignored by Git.
2. Register these exact callback URLs with the provider apps:
   - `http://localhost:3000/api/auth/github/callback`
   - `http://localhost:3000/api/auth/linkedin/callback`
3. For GitHub OAuth, request the `read:user` and `public_repo` scopes. Public repo issue creation still requires write permission on that repository.
4. For LinkedIn, enable “Sign In with LinkedIn using OpenID Connect” and request `openid profile email`.
5. Restart `npm run dev` after changing `.env.local`, then connect from each Strata app.

Production deployments must register their own HTTPS callback URLs with each provider and set the same server-only environment variables in the host configuration.

No provider secrets or access tokens are sent to client JavaScript. OAuth tokens are stored in HTTP-only, same-site cookies and used only by Strata route handlers.
