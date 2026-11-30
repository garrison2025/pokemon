# Dependency security gate

Audit exact package-lock.json with npm audit --json for all dependencies and production-only. Fail on high/critical vulnerabilities, registry errors, malformed output, or exit/report inconsistency. Record all severities and raw JSON as CI artifacts; lower severity is not described as zero vulnerabilities. Do not silently update lockfile or use --force. No new production dependencies. This is a registry-advisory check, not a penetration test or certification. The static preview does not serve a Node/Astro runtime.

Astro 7 preview enforces a single server per project. Run 46349095484 passed UI, transfer and cross-browser checks but failed when the next preview encountered an orphan npm subprocess (PID 3108). All five Astro browser harnesses now own the direct Node/Astro process and await shutdown; no test assertions are removed, and no existing unrelated process is killed. Full CI must pass before merging.
