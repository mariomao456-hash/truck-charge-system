<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Project context (read before large changes)

- **Development history & production facts**: `docs/DEVELOPMENT-JOURNAL.md`
- **Deploy / update on Tencent Cloud**: `docs/DEPLOY-TENCENT.md`
- **Multi-tenant design**: `docs/MULTI-TENANT-PLAN.md`
- **WeChat official account (planned)**: `docs/WECHAT-INTEGRATION.md`
- **Production domain**: `truck.hddjxzl.com` · server path `/var/www/truck-charge-system`
- **Never run** `npm run db:seed` on production
- **Preserve on deploy**: `prisma/dev.db`, `public/uploads/`, `.env`
- **Nginx must** serve `/uploads/` via alias (see `docs/nginx/truck-charge.conf.example`)
