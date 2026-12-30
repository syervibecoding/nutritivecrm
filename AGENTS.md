# Architecture
- Reservations stay separate from patients; their public intake runs in a Lovable Cloud Edge Function and authenticated management uses tenant-scoped queries, because prospect data has different access and lifecycle rules.
