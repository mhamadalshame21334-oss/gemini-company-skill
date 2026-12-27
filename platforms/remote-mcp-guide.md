# Remote Cloud MCP Guide — Gemini Company Skill v3.0 (15 Tools)

Deploy `server/office-server.mjs` to Render, Railway, Fly.io, or any Docker host to expose the 15-tool `company-office` MCP server over **Streamable HTTP (`/mcp`)** and **legacy SSE (`/sse`)**.

## Docker Quickstart
```bash
docker build -t gemini-company-office .
docker run -p 8080:8080 \
  -e COMPANY_MCP_TOKEN="YOUR_LONG_RANDOM_SECRET" \
  gemini-company-office
```

## Endpoints
- **Streamable HTTP MCP**: `POST https://YOUR-DOMAIN/mcp` (`Authorization: Bearer YOUR_SECRET`)
- **Legacy SSE MCP**: `GET https://YOUR-DOMAIN/sse?token=YOUR_SECRET`
- **Health**: `GET https://YOUR-DOMAIN/api/health` -> `{ "version": "3.0.0", "mcpTools": 15 }`

## All 15 Tools
`company_open_office`, `company_sync_plan`, `company_update_agent`, `company_poll_direct_messages`, `company_reply_direct_message`, `company_get_office_snapshot`, `company_hire_agent`, `company_fire_agent`, `company_create_building`, `company_get_usage_report`, `company_recommend_staffing`, `company_apply_staffing`, `company_scout_project`, `company_save_preset`, `company_load_preset`.
