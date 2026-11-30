# Dependency security gate

Audit exact package-lock.json with npm audit --json for all dependencies and production-only. Fail on high/critical vulnerabilities, registry errors, malformed output, or exit/report inconsistency. Record all severities and raw JSON as CI artifacts; lower severity is not described as zero vulnerabilities. Do not silently update lockfile or use --force. No new production dependencies. This is a registry-advisory check, not a penetration test or certification. The static preview does not serve a Node/Astro runtime.
