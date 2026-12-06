#!/usr/bin/env bash
# Creates the Job Finder VM on Google Compute Engine (free-tier e2-micro) and, optionally, a private backup bucket.
# Run from Cloud Shell or any machine with the gcloud CLI, AFTER reviewing docs/HOSTING.md.
#
#   PROJECT_ID=my-project ./deploy/gcp/provision.sh            # VM only
#   PROJECT_ID=my-project BACKUP_BUCKET=my-jobfinder-backups ./deploy/gcp/provision.sh
#
# Nothing is exposed to the internet: the app listens on 127.0.0.1 and is reached only through Tailscale.
set -euo pipefail

: "${PROJECT_ID:?Set PROJECT_ID to your Google Cloud project id}"
ZONE="${ZONE:-us-east1-b}"            # free tier: us-east1, us-central1 or us-west1 only
VM="${VM:-jobfinder}"
BACKUP_BUCKET="${BACKUP_BUCKET:-}"

cat <<EOF
About to create in project ${PROJECT_ID}:
  * Compute Engine VM '${VM}' – e2-micro, ${ZONE}, Debian 12, 30 GB standard disk
    (covered by the Google Cloud free tier: one e2-micro + 30 GB standard disk per billing account;
     if you already use your free e2-micro elsewhere this costs roughly US\$7–10/month)
  * Firewall: no inbound web ports are opened. SSH is left to Google's default rule (restrict it afterwards, see docs/HOSTING.md).
EOF
[ -n "$BACKUP_BUCKET" ] && echo "  * Cloud Storage bucket gs://${BACKUP_BUCKET} (us-east1, private, 30-day object lifecycle) – within the 5 GB free tier"
read -r -p "Proceed? Type yes: " ok
[ "$ok" = "yes" ] || { echo "Aborted."; exit 1; }

gcloud config set project "$PROJECT_ID" >/dev/null
gcloud services enable compute.googleapis.com
[ -n "$BACKUP_BUCKET" ] && gcloud services enable storage.googleapis.com

if ! gcloud compute instances describe "$VM" --zone "$ZONE" >/dev/null 2>&1; then
  gcloud compute instances create "$VM" \
    --zone "$ZONE" --machine-type e2-micro \
    --image-family debian-12 --image-project debian-cloud \
    --boot-disk-size 30GB --boot-disk-type pd-standard \
    --scopes "https://www.googleapis.com/auth/devstorage.read_write,https://www.googleapis.com/auth/logging.write" \
    --shielded-secure-boot --shielded-vtpm --shielded-integrity-monitoring \
    --metadata enable-oslogin=TRUE \
    --labels app=jobfinder
else
  echo "VM ${VM} already exists – skipping creation."
fi

if [ -n "$BACKUP_BUCKET" ]; then
  if ! gcloud storage buckets describe "gs://${BACKUP_BUCKET}" >/dev/null 2>&1; then
    gcloud storage buckets create "gs://${BACKUP_BUCKET}" --location us-east1 --uniform-bucket-level-access --public-access-prevention
    printf '{"rule":[{"action":{"type":"Delete"},"condition":{"age":30}}]}' > /tmp/jf-lifecycle.json
    gcloud storage buckets update "gs://${BACKUP_BUCKET}" --lifecycle-file /tmp/jf-lifecycle.json
  fi
  SA=$(gcloud compute instances describe "$VM" --zone "$ZONE" --format 'value(serviceAccounts[0].email)')
  gcloud storage buckets add-iam-policy-binding "gs://${BACKUP_BUCKET}" --member "serviceAccount:${SA}" --role roles/storage.objectCreator
fi

echo
echo "VM ready. Next (from the repository root on your computer):"
echo "  gcloud compute scp deploy/gcp/setup-vm.sh deploy/jobfinder.service ${VM}:/tmp/ --zone ${ZONE}"
echo "  gcloud compute scp private/profile.json ${VM}:/tmp/profile.json --zone ${ZONE}"
echo "  gcloud compute ssh ${VM} --zone ${ZONE} -- sudo BACKUP_BUCKET='${BACKUP_BUCKET}' bash /tmp/setup-vm.sh"
