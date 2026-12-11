# 02 Admins and roles (AD)

**Reuses** security-audit's authorisation check.

- **A written permissions table:** each type of account (client, team, admin), what it can see and do, and who can change permissions. Nobody sees more than their job needs. Tested by signing in as each type. `[all]` Prove: sign in as each type and try what the table says it can't do.
- **Role and status columns are not writable by the user:** admin, role, verified, plan, credits, rating. `[all]` Prove: set your own role to admin.
- **Every admin endpoint checks the role on the server.** Admin pages hidden from the menu while their endpoints stay open is a common AI pattern. `[all]` Prove: call admin endpoints as a normal user.
- **Admins sign in with two-factor.** `[all]` Dashboard, where the provider holds the setting.
- **Admin actions are logged:** who, what, when. `[all]`
- **Support or impersonation tools**, if any, are limited and logged. `[all]`
