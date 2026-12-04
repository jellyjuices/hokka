# Roadmap

Updated 2026-12-04. Open work only. The intent is in [AGENTS.md](../AGENTS.md) and [data-layer.md](data-layer.md), and it wins when the two disagree.

No open tracks. Hokka runs on Cloudflare Workers with D1.

## Later

- Move the 5-attempt unlock lockout from an in-memory Map to D1 or a Cloudflare rate-limit rule; isolates do not share memory.
- Bind R2 directly in the Worker instead of signed S3 URLs.
- Put Cloudflare Access in front of the Worker.
- Point-in-time restore drill with D1 Time Travel.
