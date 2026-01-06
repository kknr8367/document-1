# 🔐 GCP SECRETS MANAGER SETUP

## Overview
All sensitive credentials are stored in **GCP Secret Manager** and mounted as environment variables in Cloud Run services. No sensitive data is committed to the repository.

## Current Secrets Configuration

### Backend Secrets
The following secrets are configured and mounted in the backend service:

| Secret Name | Description | Mounted As |
|-------------|-------------|------------|
| `SUPABASE_URL` | Supabase project URL | `SUPABASE_URL` env var |
| `SUPABASE_ANON_KEY` | Supabase anonymous key | `SUPABASE_ANON_KEY` env var |
| `JWT_SECRET` | JWT signing secret (32+ chars) | `JWT_SECRET` env var |

### Non-Sensitive Environment Variables
These are set directly (not secrets):
- `NODE_ENV=production`
- `GCP_PROJECT_ID=kamal-test-322704`
- `GCS_BUCKET_NAME=garudaexams-uploads`

---

## How to View Secrets

```bash
# List all secrets
gcloud secrets list

# View secret metadata
gcloud secrets describe SUPABASE_URL

# Access secret value (requires permissions)
gcloud secrets versions access latest --secret="SUPABASE_URL"
```

---

## How to Update Secrets

### Update Supabase URL
```bash
echo "https://your-project.supabase.co" | gcloud secrets versions add SUPABASE_URL --data-file=-
```

### Update Supabase Anon Key
```bash
echo "your-new-anon-key" | gcloud secrets versions add SUPABASE_ANON_KEY --data-file=-
```

### Update JWT Secret
```bash
# Generate a new secure secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Update the secret
echo "your-new-jwt-secret" | gcloud secrets versions add JWT_SECRET --data-file=-
```

---

## Deployment with Secrets

### Deploy Backend with Secrets
```bash
cd backend

gcloud run deploy pdf-platform-backend \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --update-secrets=SUPABASE_URL=SUPABASE_URL:latest,SUPABASE_ANON_KEY=SUPABASE_ANON_KEY:latest,JWT_SECRET=JWT_SECRET:latest \
  --set-env-vars="NODE_ENV=production,GCP_PROJECT_ID=kamal-test-322704,GCS_BUCKET_NAME=garudaexams-uploads"
```

**Note:** PORT is automatically set by Cloud Run - do not set it manually.

---

## Create New Secrets (First Time Setup)

If secrets don't exist yet:

```bash
# Create JWT Secret
echo "garuda-exams-production-secret-2025-secure-key-minimum-32-chars" | \
  gcloud secrets create JWT_SECRET --data-file=-

# Create Supabase URL
echo "https://gjbmhkdptfmoackhloyp.supabase.co" | \
  gcloud secrets create SUPABASE_URL --data-file=-

# Create Supabase Anon Key
echo "your-anon-key-here" | \
  gcloud secrets create SUPABASE_ANON_KEY --data-file=-
```

---

## Security Best Practices

✅ **DO:**
- Store all sensitive credentials in GCP Secret Manager
- Use `:latest` version for automatic updates
- Rotate secrets regularly
- Use service-specific secrets when possible
- Review secret access logs periodically

❌ **DON'T:**
- Commit `.env` files with real credentials
- Hardcode secrets in source code
- Share secrets via email or chat
- Use the same secrets across environments
- Store secrets in CI/CD logs

---

## Troubleshooting

### Secret Access Denied
If you get permission errors:
```bash
# Grant yourself access
gcloud secrets add-iam-policy-binding SECRET_NAME \
  --member="user:your-email@gmail.com" \
  --role="roles/secretmanager.secretAccessor"
```

### Cloud Run Can't Access Secrets
Ensure the Cloud Run service account has access:
```bash
# Get the service account
gcloud run services describe pdf-platform-backend --region=us-central1 --format="value(spec.template.spec.serviceAccountName)"

# Grant access (replace SERVICE_ACCOUNT with actual value)
gcloud secrets add-iam-policy-binding SUPABASE_URL \
  --member="serviceAccount:SERVICE_ACCOUNT" \
  --role="roles/secretmanager.secretAccessor"
```

### Verify Secrets are Mounted
Check logs after deployment:
```bash
gcloud run services logs read pdf-platform-backend --region=us-central1 --limit=50
```

---

## Current Secret Versions

To check which version is currently deployed:
```bash
gcloud secrets versions list SUPABASE_URL
gcloud secrets versions list SUPABASE_ANON_KEY
gcloud secrets versions list JWT_SECRET
```

---

## Emergency: Disable a Secret Version

If a secret is compromised:
```bash
# Disable the compromised version
gcloud secrets versions disable VERSION_NUMBER --secret="SECRET_NAME"

# Create a new version
echo "new-secure-value" | gcloud secrets versions add SECRET_NAME --data-file=-

# Redeploy services
gcloud run deploy pdf-platform-backend --source . --region us-central1
```

---

## Environment Variables Reference

### Backend Service
```bash
# From GCP Secrets (sensitive)
SUPABASE_URL          # Supabase project URL
SUPABASE_ANON_KEY     # Supabase anonymous key
JWT_SECRET            # JWT signing secret

# Direct env vars (non-sensitive)
NODE_ENV              # production
GCP_PROJECT_ID        # kamal-test-322704
GCS_BUCKET_NAME       # garudaexams-uploads
PORT                  # Auto-set by Cloud Run (8080)
```

---

## Related Files

- `backend/.env.example` - Template file (no sensitive data)
- `backend/.gitignore` - Ensures `.env` is never committed
- `DEPLOY-NOW.md` - Deployment instructions
- `SUPABASE-SETUP.md` - Database setup guide

---

## Support

For issues with GCP Secret Manager:
- GCP Documentation: https://cloud.google.com/secret-manager/docs
- Cloud Run Secrets: https://cloud.google.com/run/docs/configuring/secrets

Last Updated: December 26, 2025
