# PicTechAI

PicTechAI is a no-login MVP for generating Taobao/Tmall product detail page split-screen images from one uploaded product image and structured product information.

## Features

- Public landing page with product positioning, cases, generator entry, and FAQ.
- No-login generation form for product image, selling points, specs, materials, audience, scenarios, and visual style.
- Next.js API routes for generation creation, status lookup, and ZIP download.
- Volcengine Jimeng image 4.0 provider adapter configured by environment variables.
- Local MVP storage for uploaded images, generated images, and task records.

## Environment

Copy `.env.example` to `.env.local` and fill in the image API settings:

```bash
VOLCENGINE_ACCESS_KEY_ID=
VOLCENGINE_SECRET_ACCESS_KEY=
VOLCENGINE_IMAGE_API_URL=https://visual.volcengineapi.com
VOLCENGINE_REGION=cn-north-1
VOLCENGINE_SERVICE=cv
VOLCENGINE_API_VERSION=2024-06-06
VOLCENGINE_JIMENG_REQ_KEY=jimeng_t2i_v40
VOLCENGINE_SUBMIT_ACTION=JimengT2IV40SubmitTask
VOLCENGINE_RESULT_ACTION=JimengT2IV40GetResult
VOLCENGINE_IMAGE_WIDTH=1024
VOLCENGINE_IMAGE_HEIGHT=1365
VOLCENGINE_POLL_ATTEMPTS=60
VOLCENGINE_POLL_INTERVAL_MS=2000
VOLCENGINE_CONCURRENT_RETRY_ATTEMPTS=3
VOLCENGINE_CONCURRENT_RETRY_DELAY_MS=3000
GENERATION_RETENTION_HOURS=72
GENERATION_DISABLED=false
```

The provider uses Volcengine CV OpenAPI signing with AK/SK, submits Jimeng image 4.0 async tasks sequentially, then polls the result action until image URLs are returned. Sequential submission avoids the provider concurrent limit (`50430`). The default output size is `1024x1365` because smaller `750px` outputs can be rejected by Jimeng image 4.0 with `height or width invalid`. When AK/SK variables are missing, the generator returns a clear `config_required` error.

## Commands

```bash
npm run dev
npm run lint
npm test
npm run build
```

## Runtime Storage

The MVP writes runtime data to ignored local paths:

- `.data/generations.json`
- `public/uploads/`
- `public/generated/`

For production use on a domestic cloud server, replace the local storage module with object storage and a small database while keeping the same route behavior.
