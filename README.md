# Sheets Contact MCP Bridge

A small Streamable HTTP MCP server for searching and adding CRM contacts. The public demo uses synthetic records and simulates additions without persistence. It never accesses a real spreadsheet.

## Try the demo

Run `npm ci && npm test && npm run build`. The deployed endpoint is `/mcp` on the demo site. Send MCP JSON-RPC requests with `Content-Type: application/json` and `Accept: application/json, text/event-stream`. Discover `search_contacts` and `add_contact` using `tools/list`. The add tool accepts one name, email and optional company. Delete and bulk tools are unavailable.

## Private deployment

Deploy a separate Worker or Pages project. Set `PRIVATE_MODE=true` and a strong `CONNECTOR_TOKEN` secret. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` and `SPREADSHEET_ID` as secrets. Set `SHEET_NAME` if the tab is not Contacts. Row 1 contains name, email and company, in columns A–C. Search reads rows 2–10001. Set `ALLOW_ADD_CONTACT=true` to permit single-row appends. Writes use RAW input mode.

The OAuth refresh token must authorize access to the selected spreadsheet. Never commit secrets. The server expects an Authorization bearer token for private requests. Claude's hosted custom connector may require an OAuth authorization server and discovery metadata, which this example does not provide. Validate the client's authentication requirements before deployment. Use an appropriate OAuth gateway for hosted clients and test authorization and revocation before exposing real data.

## Validation

Tests cover tool discovery, synthetic search and simulated adds, origin and bearer checks, write gating, and a mocked Google Sheets append. Real Google API access and Claude hosted-client compatibility require separate verification.

## Private integration offer

A scoped C$150 private connector setup and handover can be discussed at jeremy@jeremycarter.ca. Hosting and Google account access are arranged separately.

## Recorded walkthrough

Run `node scripts/walkthrough.mjs` to discover the live demo tools, search a synthetic contact and verify that the simulated add is not persisted. The captured output is in [walkthrough.txt](walkthrough.txt).
