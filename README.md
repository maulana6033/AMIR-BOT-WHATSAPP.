# AMIR BOT WHATSAPP

Node.js webhook starter for the official WhatsApp Business Platform (Cloud API).

## What is included

- WhatsApp webhook verification and message receiver.
- Signature validation using Meta App Secret (required in production).
- Commands: `.menu`, `.ping`, `.info`, `.waktu`, `.hitung`.
- Optional AI reply (`.ai ...`) and translation (`.translate ...`) when an OpenAI API key is configured.
- Render Blueprint file (`render.yaml`).

This repository contains the application code. **It does not create a Meta app, WhatsApp Business Account, phone number registration, hosting account, or API credentials.** The bot will not reply until those are configured.

## Deploy to Render

1. Sign in to Render and connect the GitHub account that owns this repository.
2. Create a new Blueprint from this repository and let Render read `render.yaml`.
3. Create the web service. The free instance may sleep after inactivity, so it is not suitable for guaranteed immediate 24/7 replies.
4. In the service's Environment settings, set the secret values listed below. Never commit real credentials to GitHub.
5. Deploy/redeploy and open `/health`. It reports whether required values are present.

## Required environment variables

- `WHATSAPP_TOKEN`: Meta WhatsApp Cloud API access token.
- `PHONE_NUMBER_ID`: WhatsApp Business phone number ID from Meta.
- `VERIFY_TOKEN`: a private verification phrase you create; use the exact same value in Meta's webhook configuration.
- `APP_SECRET`: App Secret from your Meta app. Required in production to validate webhook signatures.

Optional:

- `OPENAI_API_KEY`: enables `.ai` and `.translate`.
- `OPENAI_MODEL`: defaults to `gpt-4o-mini`.
- `BOT_NAME`: display name; defaults to `AMIR BOT`.
- `GRAPH_API_VERSION`: Graph API version; confirm a currently supported version in Meta's dashboard/docs before changing it.

## Configure WhatsApp Cloud API

1. In Meta for Developers, create or select an app and add the WhatsApp product/use case.
2. Set up a WhatsApp Business Account and a phone number according to Meta's current onboarding requirements.
3. Copy the access token and phone number ID into the Render environment settings. Do not send them in chat or put them in source files.
4. In the WhatsApp webhook settings, use your Render service URL followed by `/webhook`.
5. Enter the same `VERIFY_TOKEN` value, verify the callback URL, and subscribe to the `messages` field for the WhatsApp Business Account object.
6. Use Meta's test tools/test number first. Confirm the sender is permitted and that messaging policies and any template requirements are followed.

## Test

- `GET /` confirms the web process responds.
- `GET /health` reports configuration status and missing variable names (never values).
- Send `.menu` from an allowed/test WhatsApp account after the webhook is verified and subscribed.

## Security

- Keep all access tokens, App Secret, and API keys in Render's secret environment settings.
- If a credential is exposed, revoke/rotate it in the provider dashboard.
- Production webhook POST requests are rejected unless `APP_SECRET` is configured and the Meta signature is valid.
- This starter does not include a persistent database, admin dashboard, group moderation, or durable message queue.


## Cloudflare Workers deployment

A Cloudflare Workers version is available in `worker.js` and is deployed as:

- Worker: `amir-bot-whatsapp`
- Endpoint: https://amir-bot-whatsapp.amirmaulana603.workers.dev
- Health check: `/health`
- Meta webhook: `/webhook`

Configure these values as Worker secrets in Cloudflare (never commit them to GitHub):

- `WHATSAPP_TOKEN`
- `PHONE_NUMBER_ID`
- `APP_SECRET`
- `VERIFY_TOKEN` (already stored in Cloudflare; use the matching value in Meta webhook settings)

Optional AI feature:
- `OPENAI_API_KEY`

The Worker currently responds to `.menu`, `.ping`, `.info`, `.waktu`, `.hitung`, and optional `.ai` / `.translate`. It is deployed, but it will not process real WhatsApp messages until the Meta WhatsApp Cloud API credentials and webhook subscription are configured.

Cloudflare Workers Free currently includes up to 100,000 requests per day, subject to CPU and other plan limits. See [Cloudflare Workers limits](https://developers.cloudflare.com/workers/platform/limits/).
