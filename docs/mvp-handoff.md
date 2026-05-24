# PicTechAI MVP Handoff

## Current State

PicTechAI is a no-login Next.js MVP for generating Taobao/Tmall product detail page split-screen images from one uploaded product image and structured product information.

The app is on branch `feat/mvp-ai-product-pages` and uses:

- Next.js App Router with TypeScript and Tailwind CSS
- Local runtime storage under ignored paths: `.data/`, `public/uploads/`, `public/generated/`
- Volcengine CV OpenAPI signing with AK/SK
- Jimeng image 4.0 async task flow

## Important Runtime Configuration

Create `.env.local` from `.env.example`.

Required:

- `VOLCENGINE_ACCESS_KEY_ID`
- `VOLCENGINE_SECRET_ACCESS_KEY`

Important defaults:

- `VOLCENGINE_IMAGE_API_URL=https://visual.volcengineapi.com`
- `VOLCENGINE_REGION=cn-north-1`
- `VOLCENGINE_SERVICE=cv`
- `VOLCENGINE_API_VERSION=2024-06-06`
- `VOLCENGINE_JIMENG_REQ_KEY=jimeng_t2i_v40`
- `VOLCENGINE_SUBMIT_ACTION=JimengT2IV40SubmitTask`
- `VOLCENGINE_RESULT_ACTION=JimengT2IV40GetResult`
- `VOLCENGINE_IMAGE_WIDTH=1024`
- `VOLCENGINE_IMAGE_HEIGHT=1365`

Do not commit `.env.local`, `.data/`, `public/uploads/`, or `public/generated/`.

## Generation Flow

1. User opens `/` or `/tool`.
2. User uploads a product image and fills product fields.
3. `POST /api/generations` saves the upload locally.
4. The provider builds six detail-page prompts.
5. Each prompt is submitted sequentially to `JimengT2IV40SubmitTask`.
6. The returned `task_id` is polled via `JimengT2IV40GetResult`.
7. Result images are saved to `public/generated/`.
8. The API returns a `succeeded` generation record.
9. `GET /api/generations/:id` retrieves the record.
10. `GET /api/generations/:id/download` returns a ZIP of all generated images.

## Issues Found And Fixed

- Provider concurrent limit:
  - Error: `50430 Request Has Reached API Concurrent Limit`
  - Fix: changed six image tasks from `Promise.all` to sequential submit/poll.

- Firewalled response wrapper:
  - Error: `submit response did not include task_id`
  - Fix: parser now supports Volcengine `Result.data.task_id` and `Result.data.image_urls`.

- Invalid output size:
  - Error: `height or width invalid`
  - Fix: changed default generation size from `750x1000` to `1024x1365`.

## Verified End To End

Full-chain verification was run locally against real Jimeng credentials.

Checks:

- `/` returned `200`
- `/tool` returned `200`
- `npm test` passed: `9/9`
- `npm run lint` passed
- `npm run build` passed
- Real `POST /api/generations` returned `200`
- Generated task status was `succeeded`
- Generated image count was `6`
- `GET /api/generations/:id` returned `200`
- `GET /api/generations/:id/download` returned `200`
- ZIP contained six images

Verified generation ID:

`fb9e9604-4438-44f8-bded-83e9e48d3f39`

## Commands

```bash
npm run dev
npm test
npm run lint
npm run build
```

## Next Development Notes

- Replace local JSON/file storage with object storage and a small database before public deployment.
- Add cost controls before opening to real users.
- Consider generating fewer screens by default if generation time or cost is too high.
- Improve prompt quality and section-specific copy after reviewing real output quality.
- The current PowerShell console may display Chinese JSON as mojibake; use Node or browser responses for UTF-8 checks.
